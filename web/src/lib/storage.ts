/**
 * 本地持久化：IndexedDB 为主，localStorage 为辅。
 *
 * 目标：刷新页面不丢失已填内容；未登录也必须本地自动保存。
 * 存储分层：
 *   - IndexedDB（database: pixelharbour）：保存完整草稿快照、回答历史、偏好设置
 *   - localStorage：保存轻量索引（当前分支、最后更新时间），供首屏快速恢复
 */

const DB_NAME = 'pixelharbour';
const DB_VERSION = 1;
const STORE_DRAFT = 'draft';
const STORE_HISTORY = 'history';
const STORE_PREFS = 'prefs';

export const LOCAL_KEYS = {
  /** 首屏快速恢复用的轻量索引 */
  index: 'pixelharbour:index',
  /** 导出备份使用的 localStorage 镜像（IndexedDB 不可用时的兜底） */
  mirror: 'pixelharbour:mirror',
} as const;

export interface DraftSnapshot {
  version: number;
  answers: Record<string, string | string[] | number | undefined>;
  branches: string[];
  currentQuestionId: string | null;
  visited: string[];
  /** 恢复时停留的阶段：island / matrix / questions / result */
  phase?: 'island' | 'matrix' | 'questions' | 'result';
  branchHistory?: {
    branches: string[];
    answers: Record<string, string | string[] | number | undefined>;
    at: string;
  }[];
  updatedAt: string;
}

export interface HistoryEntry {
  id: string;
  at: string;
  questionId: string;
  value: string | string[] | number | undefined;
  /** 该次修改的原因 */
  reason: 'answer' | 'branch-change' | 'restore' | 'clear';
}

export interface Prefs {
  /** 是否已同意隐私说明 */
  privacyAccepted: boolean;
  /** 语音输入默认语种 */
  speechLang: string;
  /** 侧边栏是否折叠 */
  sidebarCollapsed: boolean;
  updatedAt: string;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DRAFT)) db.createObjectStore(STORE_DRAFT);
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PREFS)) db.createObjectStore(STORE_PREFS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
  return dbPromise;
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest,
): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(storeName, mode);
      const req = fn(tx.objectStore(storeName));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/** localStorage 安全读写（隐私模式下 localStorage 可能抛异常）。 */
function lsGet<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function lsSet(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 存储不可用时静默降级 */
  }
}

function lsRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* noop */
  }
}

/** 保存草稿。同时写入 IndexedDB 与 localStorage 镜像。 */
export async function saveDraft(draft: DraftSnapshot): Promise<void> {
  lsSet(LOCAL_KEYS.mirror, draft);
  lsSet(LOCAL_KEYS.index, {
    branches: draft.branches,
    currentQuestionId: draft.currentQuestionId,
    updatedAt: draft.updatedAt,
  });
  await withStore(STORE_DRAFT, 'readwrite', (store) => store.put(draft, 'current'));
}

/** 读取草稿。IndexedDB 与 localStorage 镜像取更新时间较新的一份，避免任一侧陈旧。 */
export async function loadDraft(): Promise<DraftSnapshot | null> {
  const fromDb = await withStore<DraftSnapshot>(STORE_DRAFT, 'readonly', (store) =>
    store.get('current'),
  );
  const fromLs = lsGet<DraftSnapshot>(LOCAL_KEYS.mirror);
  if (fromDb && fromLs) {
    return fromLs.updatedAt > fromDb.updatedAt ? fromLs : fromDb;
  }
  return fromDb ?? fromLs;
}

/** 追加一条历史记录。 */
export async function pushHistory(entry: HistoryEntry): Promise<void> {
  await withStore(STORE_HISTORY, 'readwrite', (store) => store.put(entry));
  // localStorage 保留最近 50 条作为兜底
  const list = lsGet<HistoryEntry[]>(`${LOCAL_KEYS.mirror}:history`) ?? [];
  list.unshift(entry);
  lsSet(`${LOCAL_KEYS.mirror}:history`, list.slice(0, 50));
}

/** 读取历史记录。 */
export async function loadHistory(): Promise<HistoryEntry[]> {
  const fromDb = await withStore<HistoryEntry[]>(STORE_HISTORY, 'readonly', (store) =>
    store.getAll(),
  );
  if (fromDb && fromDb.length > 0) {
    return fromDb.sort((a, b) => b.at.localeCompare(a.at));
  }
  return lsGet<HistoryEntry[]>(`${LOCAL_KEYS.mirror}:history`) ?? [];
}

/** 保存偏好设置。 */
export async function savePrefs(prefs: Prefs): Promise<void> {
  lsSet(`${LOCAL_KEYS.mirror}:prefs`, prefs);
  await withStore(STORE_PREFS, 'readwrite', (store) => store.put(prefs, 'current'));
}

/** 读取偏好设置。 */
export async function loadPrefs(): Promise<Prefs | null> {
  const fromDb = await withStore<Prefs>(STORE_PREFS, 'readonly', (store) => store.get('current'));
  if (fromDb) return fromDb;
  return lsGet<Prefs>(`${LOCAL_KEYS.mirror}:prefs`);
}

/** 清空全部本地数据（草稿 + 历史 + 偏好 + 镜像）。 */
export async function clearAll(): Promise<void> {
  await withStore(STORE_DRAFT, 'readwrite', (store) => store.delete('current'));
  await withStore(STORE_HISTORY, 'readwrite', (store) => store.clear());
  await withStore(STORE_PREFS, 'readwrite', (store) => store.delete('current'));
  lsRemove(LOCAL_KEYS.mirror);
  lsRemove(LOCAL_KEYS.index);
  lsRemove(`${LOCAL_KEYS.mirror}:history`);
  lsRemove(`${LOCAL_KEYS.mirror}:prefs`);
}

/** 导出备份（完整 JSON 字符串）。 */
export async function exportBackup(): Promise<string> {
  const [draft, history, prefs] = await Promise.all([
    loadDraft(),
    loadHistory(),
    loadPrefs(),
  ]);
  const backup = {
    format: 'pixelharbour-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    draft,
    history,
    prefs,
  };
  return JSON.stringify(backup, null, 2);
}

export interface RestoreResult {
  ok: boolean;
  message: string;
}

/** 导入备份。校验格式后写回本地存储。 */
export async function importBackup(json: string): Promise<RestoreResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, message: '备份文件不是有效的 JSON。' };
  }
  const backup = parsed as {
    format?: string;
    version?: number;
    draft?: DraftSnapshot;
    history?: HistoryEntry[];
    prefs?: Prefs;
  };
  if (!backup || backup.format !== 'pixelharbour-backup' || !backup.draft) {
    return { ok: false, message: '这不是像素港的备份文件。' };
  }
  try {
    await saveDraft(backup.draft);
    if (backup.prefs) await savePrefs(backup.prefs);
    for (const entry of backup.history ?? []) {
      await withStore(STORE_HISTORY, 'readwrite', (store) => store.put(entry));
    }
    lsSet(`${LOCAL_KEYS.mirror}:history`, (backup.history ?? []).slice(0, 50));
    return { ok: true, message: '备份已恢复。' };
  } catch {
    return { ok: false, message: '恢复失败：本地存储写入异常。' };
  }
}

/** 触发浏览器下载。 */
export function downloadText(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
