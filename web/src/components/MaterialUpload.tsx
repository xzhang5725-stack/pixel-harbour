/**
 * 材料上传记录：让用户把手机微信 / 手机文件 / 电脑 / QQ 里的材料拖进来或粘贴进来，
 * 只记录文件名与用户给的备注，绝不读取文件内容、不上传、不联网。
 */
import { useCallback, useRef, useState } from 'react';
import { useLang } from '../lib/i18n';

interface UploadRecord {
  name: string;
  note: string;
  addedAt: string;
}

const KEY = 'pixelharbour:material-records:v1';

function load(): UploadRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

export function MaterialUpload() {
  const { L } = useLang();
  const [records, setRecords] = useState<UploadRecord[]>(load);
  const [note, setNote] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const persist = useCallback((next: UploadRecord[]) => {
    setRecords(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 忽略 */ }
  }, []);

  const addFiles = useCallback((files: FileList | File[]) => {
    const list = Array.from(files);
    if (!list.length) return;
    // 只取文件名，不读取内容
    const next = [
      ...list.map((f) => ({ name: f.name, note: note.trim(), addedAt: new Date().toLocaleDateString() })),
      ...records,
    ];
    persist(next);
    setNote('');
  }, [note, records, persist]);

  const addFromText = useCallback(() => {
    const name = note.trim();
    if (!name) return;
    // 用户可能直接把文件名 / 路径粘贴进来，只当作文本记录
    persist([{ name: name.slice(0, 120), note: '', addedAt: new Date().toLocaleDateString() }, ...records]);
    setNote('');
  }, [note, records, persist]);

  const remove = useCallback((idx: number) => {
    persist(records.filter((_, i) => i !== idx));
  }, [records, persist]);

  return (
    <section className="panel upload-panel" id="material-upload" aria-label={L('材料上传记录')}>
      <h2 className="panel__title">📎 {L('材料上传记录')}</h2>
      <p className="panel__sub">
        {L('可以把微信、手机文件、电脑或 QQ 里的材料拖进下面的框，或点按钮选择文件。这里只记下文件名和你写的备注，帮你记住「准备到哪一步」；不会读取文件里的内容，也不会上传到任何地方。')}
      </p>

      <div className="notice notice--danger upload-privacy">
        <span className="notice__title">🔒 {L('隐私说明')}</span>
        {L('本功能只记录文件名文字，不打开文件、不读取内容、不联网上传。记录只保存在你的浏览器本机。请不要把证件号码等敏感信息写进备注。')}
      </div>

      <div
        className={`upload-drop ${dragOver ? 'is-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
          else addFromText();
        }}
      >
        <div className="upload-drop__icon">📂</div>
        <p>{L('把文件拖到这里，或点下面的按钮选择文件')}</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }}
        />
        <button type="button" className="btn btn--sm btn--primary" data-sfx="click"
          onClick={() => inputRef.current?.click()}>
          {L('选择文件')}
        </button>
      </div>

      <div className="upload-note-row">
        <input className="field" value={note} onChange={(e) => setNote(e.target.value)}
          placeholder={L('备注，例如：身份证正反面已拍照（可留空）')}
          aria-label={L('备注')} />
        <button type="button" className="btn btn--sm btn--ghost" data-sfx="click" onClick={addFromText}>
          {L('粘贴文件名')}
        </button>
      </div>
      <p className="muted upload-naming">
        {L('命名参考')}：<code>香港身份证-正面.jpg</code> · <code>港澳通行证-签注页.jpg</code> · <code>录取通知书.pdf</code> · <code>存款证明-2026.pdf</code>
      </p>

      {records.length ? (
        <ul className="upload-list">
          {records.map((r, i) => (
            <li key={`${r.name}-${i}`}>
              <span className="upload-list__name">📄 {r.name}</span>
              {r.note ? <span className="muted"> · {r.note}</span> : null}
              <span className="muted upload-list__date"> · {r.addedAt}</span>
              <button type="button" className="btn btn--sm btn--ghost" onClick={() => remove(i)}
                aria-label={L('删除记录')} data-sfx="cancel">✕</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{L('还没有上传记录。')}</p>
      )}
    </section>
  );
}
