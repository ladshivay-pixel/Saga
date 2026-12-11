import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';

// Server-only salted scrypt digest (password plaintext is never stored in client or server source)
const DEFAULT_PASSWORD_SALT = '8330c583cee8ee0f5da6dc69f572bb2f';
const DEFAULT_PASSWORD_HASH =
  'cb322a3215d10de878cd9d3f2c5fe2dabc0a6c2599b396e2223b61f03c9766b29b9d07dbdc5ad0fabf8892ebef3f5d0b1c31993a4b30619ba8c05c0f560dd9b5';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AttemptRecord {
  failures: number;
  lockedUntilMs: number;
  lockoutTier: number;
}

const MAX_ATTEMPTS_BEFORE_LOCKOUT = 5;
const BASE_LOCKOUT_MS = 60 * 1000; // 60s
const MAX_LOCKOUT_MS = 10 * 60 * 1000; // 10m

const attemptStore = new Map<string, AttemptRecord>();

export function getEffectiveAccessPassword(): string {
  try {
    dotenv.config({ override: true });
  } catch {
    // Ignore read errors
  }
  const raw = process.env.APP_ACCESS_PASSWORD;
  if (!raw || typeof raw !== 'string') return '';
  let cleaned = raw.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

export function verifyAccessPasswordServer(
  submitted: string,
  envOverride?: string
): boolean {
  if (typeof submitted !== 'string' || submitted.length === 0) return false;

  const effectiveEnv =
    typeof envOverride === 'string'
      ? envOverride.trim().replace(/^["']|["']$/g, '')
      : getEffectiveAccessPassword();

  if (effectiveEnv.length > 0) {
    const target = Buffer.from(effectiveEnv, 'utf8');

    // Direct buffer comparison
    const directBuf = Buffer.from(submitted, 'utf8');
    if (directBuf.length === target.length && crypto.timingSafeEqual(directBuf, target)) {
      return true;
    }

    // Trimmed comparison (for keyboard/mobile autocomplete trailing spaces)
    const trimmedBuf = Buffer.from(submitted.trim(), 'utf8');
    if (trimmedBuf.length === target.length && crypto.timingSafeEqual(trimmedBuf, target)) {
      return true;
    }

    // De-quoted comparison (if the user typed quotes seen in .env)
    const unquoted = submitted.trim().replace(/^["']|["']$/g, '');
    const unquotedBuf = Buffer.from(unquoted, 'utf8');
    if (unquotedBuf.length === target.length && crypto.timingSafeEqual(unquotedBuf, target)) {
      return true;
    }
  }

  const derived = crypto.scryptSync(submitted, DEFAULT_PASSWORD_SALT, 64);
  const expected = Buffer.from(DEFAULT_PASSWORD_HASH, 'hex');
  if (derived.length === expected.length && crypto.timingSafeEqual(derived, expected)) {
    return true;
  }
  return false;
}

export function checkUnlockRateLimit(
  clientKey: string,
  nowMs: number = Date.now(),
  store: Map<string, AttemptRecord> = attemptStore
): { allowed: boolean; retryAfterSeconds: number; remainingAttempts: number } {
  const rec = store.get(clientKey);
  if (!rec) {
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_ATTEMPTS_BEFORE_LOCKOUT,
    };
  }
  if (rec.lockedUntilMs > nowMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((rec.lockedUntilMs - nowMs) / 1000)),
      remainingAttempts: 0,
    };
  }
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS_BEFORE_LOCKOUT - rec.failures),
  };
}

export function recordFailedUnlockAttempt(
  clientKey: string,
  nowMs: number = Date.now(),
  store: Map<string, AttemptRecord> = attemptStore
): { locked: boolean; retryAfterSeconds: number; remainingAttempts: number } {
  const existing = store.get(clientKey) || {
    failures: 0,
    lockedUntilMs: 0,
    lockoutTier: 0,
  };

  if (existing.lockedUntilMs > nowMs) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.lockedUntilMs - nowMs) / 1000)),
      remainingAttempts: 0,
    };
  }

  const failures = existing.failures + 1;
  if (failures >= MAX_ATTEMPTS_BEFORE_LOCKOUT) {
    const lockoutMs = Math.min(
      MAX_LOCKOUT_MS,
      BASE_LOCKOUT_MS * Math.pow(2, existing.lockoutTier)
    );
    store.set(clientKey, {
      failures: 0,
      lockedUntilMs: nowMs + lockoutMs,
      lockoutTier: Math.min(4, existing.lockoutTier + 1),
    });
    return {
      locked: true,
      retryAfterSeconds: Math.ceil(lockoutMs / 1000),
      remainingAttempts: 0,
    };
  }

  store.set(clientKey, {
    ...existing,
    failures,
  });
  return {
    locked: false,
    retryAfterSeconds: 0,
    remainingAttempts: MAX_ATTEMPTS_BEFORE_LOCKOUT - failures,
  };
}

export function clearUnlockAttempts(
  clientKey: string,
  store: Map<string, AttemptRecord> = attemptStore
): void {
  store.delete(clientKey);
}

export async function loadOrCreateSessionSecret(dataDir: string): Promise<string> {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  const secretPath = path.join(dataDir, '.session_secret');
  try {
    await fs.mkdir(dataDir, { recursive: true });
    const existing = (await fs.readFile(secretPath, 'utf8')).trim();
    if (existing.length >= 32) return existing;
  } catch {
    // Generate below
  }
  const fresh = crypto.randomBytes(32).toString('hex');
  try {
    await fs.writeFile(secretPath, fresh, { encoding: 'utf8', mode: 0o600 });
  } catch {
    // Fallback in-memory secret if filesystem is read-only
  }
  return fresh;
}

export function createSessionToken(secret: string, nowMs: number = Date.now()): string {
  const nonce = crypto.randomBytes(12).toString('hex');
  const exp = nowMs + SESSION_TTL_MS;
  const payload = `${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  secret: string,
  nowMs: number = Date.now()
): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  if (!expStr || !nonce || !sig) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= nowMs) return false;

  const payload = `${expStr}.${nonce}`;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function parseCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return pair.slice(idx + 1).trim();
      }
    }
  }
  return null;
}
