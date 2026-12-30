import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// Completely separate signing secret from the portfolio admin backend
const CP_SECRET_FILE = path.resolve(process.cwd(), 'data', '.careerpilot-jwt-secret');

function loadCareerPilotJwtSecret(): string {
  const fromEnv = process.env.CAREERPILOT_JWT_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 24) {
    return fromEnv;
  }
  try {
    if (fs.existsSync(CP_SECRET_FILE)) {
      const existing = fs.readFileSync(CP_SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    fs.mkdirSync(path.dirname(CP_SECRET_FILE), { recursive: true });
    const generated = crypto.randomBytes(48).toString('base64url');
    fs.writeFileSync(CP_SECRET_FILE, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(48).toString('base64url');
  }
}

const CP_JWT_SECRET = loadCareerPilotJwtSecret();
export const CP_ACCESS_TTL_SEC = 1800; // 30 minutes
export const CP_REFRESH_TTL_SEC = 604800; // 7 days

export function cpHashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function cpVerifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, originalHex] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export interface CPJwtPayload {
  sub: string;
  email: string;
  role?: string;
  aud: 'careerpilot-ai';
  type: 'cp_access' | 'cp_refresh';
  jti: string;
  iat: number;
  exp: number;
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

export function cpSignToken(
  payload: Omit<CPJwtPayload, 'iat' | 'exp' | 'jti' | 'aud'>,
  ttlSec: number
): { token: string; jti: string; exp: number } {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + ttlSec;
  const jti = crypto.randomUUID();
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(
    JSON.stringify({ ...payload, aud: 'careerpilot-ai', jti, iat, exp })
  );
  const signature = crypto
    .createHmac('sha256', CP_JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return { token: `${header}.${body}.${signature}`, jti, exp };
}

export function cpVerifyToken(
  token: string,
  expectedType: 'cp_access' | 'cp_refresh'
): CPJwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', CP_JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as CPJwtPayload;
    if (payload.aud !== 'careerpilot-ai') return null;
    if (payload.type !== expectedType) return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// Per-IP rate limiter for CareerPilot auth endpoints
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

export function cpCheckRateLimit(key: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 0, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export function cpRecordFailure(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export function cpClearFailures(key: string): void {
  attempts.delete(key);
}

// Strict safe URL check for user links (blocks javascript: / data: / vbscript:)
export function cpIsSafeUrl(value: string): boolean {
  if (!value || !value.trim()) return true;
  const trimmed = value.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

// Strict slug validator for official Greenhouse/Lever public ATS endpoints (prevents SSRF)
export function cpIsValidAtsSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-_]{0,80}$/i.test(slug.trim());
}

// Sanitize untrusted plain-text HTML tags from external ATS job descriptions
export function cpStripHtml(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>|<\/li>|<\/div>|<\/h[1-6]>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---------- AES-256-GCM Secret Encryption for Admin Credentials ----------
const CP_ENC_KEY_FILE = path.resolve(process.cwd(), 'data', '.careerpilot-secret-key');

function loadEncryptionKey(): Buffer {
  const fromEnv = process.env.CAREERPILOT_ENCRYPTION_KEY?.trim();
  if (fromEnv && fromEnv.length >= 16) {
    return crypto.createHash('sha256').update(fromEnv).digest();
  }
  try {
    if (fs.existsSync(CP_ENC_KEY_FILE)) {
      const hex = fs.readFileSync(CP_ENC_KEY_FILE, 'utf8').trim();
      if (/^[0-9a-f]{64}$/i.test(hex)) return Buffer.from(hex, 'hex');
    }
    fs.mkdirSync(path.dirname(CP_ENC_KEY_FILE), { recursive: true });
    const generated = crypto.randomBytes(32);
    fs.writeFileSync(CP_ENC_KEY_FILE, generated.toString('hex'), { mode: 0o600 });
    return generated;
  } catch {
    return crypto.createHash('sha256').update(CP_JWT_SECRET).digest();
  }
}

const CP_ENC_KEY = loadEncryptionKey();

export function cpEncryptSecret(plain: string): string {
  const trimmed = plain.trim();
  if (!trimmed) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', CP_ENC_KEY, iv);
  const enc = Buffer.concat([cipher.update(trimmed, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `aes256:${iv.toString('base64url')}:${tag.toString('base64url')}:${enc.toString('base64url')}`;
}

export function cpDecryptSecret(stored: string): string {
  if (!stored || !stored.startsWith('aes256:')) return '';
  try {
    const [, ivB64, tagB64, dataB64] = stored.split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', CP_ENC_KEY, Buffer.from(ivB64, 'base64url'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64url')),
      decipher.final(),
    ]);
    return dec.toString('utf8');
  } catch {
    return '';
  }
}

export function cpMaskSecret(plainOrEncrypted: string): string {
  if (!plainOrEncrypted) return '';
  const raw = plainOrEncrypted.startsWith('aes256:')
    ? cpDecryptSecret(plainOrEncrypted)
    : plainOrEncrypted;
  if (!raw) return '••••••••';
  if (raw.length <= 4) return '••••';
  return `••••${raw.slice(-4)}`;
}

