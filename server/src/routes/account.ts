/**
 * 可选账号与云端备份：/api/account/*
 *
 * 说明：
 *   - 账号功能完全可选。未登录时前端依然使用 localStorage + IndexedDB 本地自动保存。
 *   - 账号体系为本项目自建，与任何第三方站点无关联、不共享任何数据或 Cookie。
 *   - 密码使用 scrypt 加盐哈希存储；令牌使用 HMAC 签名的自包含 token。
 *   - 数据落盘在 DATA_DIR 指定的目录（默认 ./data），部署到容器时挂卷即可。
 */
import { Router } from 'express';
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { config } from '../config.js';

export const accountRouter = Router();

interface Account {
  id: string;
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface BackupRecord {
  id: string;
  username: string;
  payload: unknown;
  updatedAt: string;
}

const dataDir = resolve(config.dataDir);
if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });

const accountsFile = join(dataDir, 'accounts.json');
const backupsFile = join(dataDir, 'backups.json');

function readJson<T>(file: string, fallback: T): T {
  try {
    if (!existsSync(file)) return fallback;
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(file: string, value: unknown): void {
  writeFileSync(file, JSON.stringify(value, null, 2), 'utf8');
}

function loadAccounts(): Account[] {
  return readJson<Account[]>(accountsFile, []);
}

function loadBackups(): BackupRecord[] {
  return readJson<BackupRecord[]>(backupsFile, []);
}

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex');
}

function sign(payload: string): string {
  return createHmac('sha256', config.accountSecret).update(payload).digest('base64url');
}

function issueToken(accountId: string): string {
  const body = `${accountId}.${Date.now()}`;
  return `${Buffer.from(body).toString('base64url')}.${sign(body)}`;
}

function verifyToken(token: string): string | null {
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;
  const body = Buffer.from(encoded, 'base64url').toString('utf8');
  const expected = sign(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return body.split('.')[0] ?? null;
}

function currentUser(req: { headers: Record<string, unknown> }): Account | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) return null;
  const accountId = verifyToken(header.slice(7));
  if (!accountId) return null;
  return loadAccounts().find((a) => a.id === accountId) ?? null;
}

accountRouter.post('/account/register', (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || username.trim().length < 3 || username.length > 32) {
    res.status(400).json({ error: 'invalid_username', message: '用户名需为 3-32 个字符。' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8) {
    res.status(400).json({ error: 'invalid_password', message: '密码至少 8 位。' });
    return;
  }

  const accounts = loadAccounts();
  if (accounts.some((a) => a.username === username.trim())) {
    res.status(409).json({ error: 'username_taken', message: '该用户名已被使用。' });
    return;
  }

  const salt = randomBytes(16).toString('hex');
  const account: Account = {
    id: randomUUID(),
    username: username.trim(),
    salt,
    passwordHash: hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };
  accounts.push(account);
  writeJson(accountsFile, accounts);

  res.json({ token: issueToken(account.id), username: account.username });
});

accountRouter.post('/account/login', (req, res) => {
  const { username, password } = req.body ?? {};
  const accounts = loadAccounts();
  const account = accounts.find((a) => a.username === String(username ?? '').trim());
  if (!account) {
    res.status(401).json({ error: 'invalid_credentials', message: '用户名或密码不正确。' });
    return;
  }
  const expected = Buffer.from(account.passwordHash, 'hex');
  const actual = Buffer.from(hashPassword(String(password ?? ''), account.salt), 'hex');
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    res.status(401).json({ error: 'invalid_credentials', message: '用户名或密码不正确。' });
    return;
  }
  res.json({ token: issueToken(account.id), username: account.username });
});

accountRouter.get('/account/me', (req, res) => {
  const account = currentUser(req as never);
  if (!account) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  res.json({ username: account.username, createdAt: account.createdAt });
});

accountRouter.post('/account/backup', (req, res) => {
  const account = currentUser(req as never);
  if (!account) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const payload = (req.body as { payload?: unknown })?.payload;
  if (payload === undefined) {
    res.status(400).json({ error: 'missing_payload' });
    return;
  }

  const backups = loadBackups();
  const record: BackupRecord = {
    id: account.id,
    username: account.username,
    payload,
    updatedAt: new Date().toISOString(),
  };
  const index = backups.findIndex((b) => b.id === account.id);
  if (index >= 0) backups[index] = record;
  else backups.push(record);
  writeJson(backupsFile, backups);

  res.json({ ok: true, updatedAt: record.updatedAt });
});

accountRouter.get('/account/backup', (req, res) => {
  const account = currentUser(req as never);
  if (!account) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const record = loadBackups().find((b) => b.id === account.id);
  res.json({ payload: record?.payload ?? null, updatedAt: record?.updatedAt ?? null });
});

accountRouter.delete('/account/backup', (req, res) => {
  const account = currentUser(req as never);
  if (!account) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const remaining = loadBackups().filter((b) => b.id !== account.id);
  writeJson(backupsFile, remaining);
  res.json({ ok: true });
});
