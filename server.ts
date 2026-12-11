import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  verifyAccessPasswordServer,
  checkUnlockRateLimit,
  recordFailedUnlockAttempt,
  clearUnlockAttempts,
  loadOrCreateSessionSecret,
  createSessionToken,
  verifySessionToken,
  parseCookieValue,
} from './serverAuth.ts';

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE_PATH = path.resolve(DATA_DIR, 'pwx_members_db.json');
const APP_STATE_FILE_PATH = path.resolve(DATA_DIR, 'pwx_app_state.json');

const SESSION_COOKIE_NAME = 'sagabwx_session';

const sessionSecret = await loadOrCreateSessionSecret(DATA_DIR);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));

// Security hardening headers (keeps preview iframe functional)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

function getClientKey(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function extractRequestToken(req: express.Request): string | null {
  const cookieToken = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
  if (cookieToken) return cookieToken;
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function isRequestAuthenticated(req: express.Request): boolean {
  const token = extractRequestToken(req);
  return verifySessionToken(token, sessionSecret);
}

function requireAuthSession(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (!isRequestAuthenticated(req)) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  next();
}

function setSessionCookie(req: express.Request, res: express.Response, token: string) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${7 * 24 * 60 * 60}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    ...(isHttps ? ['Secure'] : []),
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    ...(isHttps ? ['Secure'] : []),
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

// GET /api/auth/session - Verify active server-signed session
app.get('/api/auth/session', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ authenticated: isRequestAuthenticated(req) });
});

// POST /api/auth/unlock - Rate-limited, timing-safe server-only password verification
app.post('/api/auth/unlock', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const clientKey = getClientKey(req);
  const rate = checkUnlockRateLimit(clientKey);
  if (!rate.allowed) {
    return res.status(429).json({
      success: false,
      retryAfterSeconds: rate.retryAfterSeconds,
      error: `Too many failed attempts. Wait ${rate.retryAfterSeconds}s before retrying.`,
    });
  }

  const submitted = typeof req.body?.password === 'string' ? req.body.password : '';
  if (verifyAccessPasswordServer(submitted)) {
    clearUnlockAttempts(clientKey);
    const token = createSessionToken(sessionSecret);
    setSessionCookie(req, res, token);
    return res.json({ success: true, token });
  }

  const fail = recordFailedUnlockAttempt(clientKey);
  if (fail.locked) {
    return res.status(429).json({
      success: false,
      retryAfterSeconds: fail.retryAfterSeconds,
      error: `Too many failed attempts. Locked for ${fail.retryAfterSeconds}s.`,
    });
  }

  return res.status(401).json({
    success: false,
    remainingAttempts: fail.remainingAttempts,
    error: `Incorrect access password (${fail.remainingAttempts} ${
      fail.remainingAttempts === 1 ? 'attempt' : 'attempts'
    } left before cooldown).`,
  });
});

// POST /api/auth/logout - Revoke session cookie
app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  return res.json({ success: true });
});

async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // Ignore already exists
  }
}

// GET /api/members-db
app.get('/api/members-db', requireAuthSession, async (_req, res) => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DB_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return res.json({ success: true, members: parsed });
    }
  } catch {
    // File doesn't exist yet or invalid JSON
  }
  return res.json({ success: false, members: null });
});

// POST /api/members-db
app.post('/api/members-db', requireAuthSession, async (req, res) => {
  try {
    const { members } = req.body;
    if (!Array.isArray(members)) {
      return res.status(400).json({ error: 'Invalid members payload' });
    }
    await ensureDataDir();
    await fs.writeFile(DB_FILE_PATH, JSON.stringify(members, null, 2), 'utf-8');
    return res.json({ success: true, count: members.length });
  } catch (err) {
    console.error('Failed to save members to database:', err);
    return res.status(500).json({ error: 'Failed to write to database' });
  }
});

// GET /api/app-state
app.get('/api/app-state', requireAuthSession, async (_req, res) => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(APP_STATE_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(data);
    return res.json({ success: true, state: parsed });
  } catch {
    return res.json({ success: false, state: null });
  }
});

// POST /api/app-state
app.post('/api/app-state', requireAuthSession, async (req, res) => {
  try {
    const incoming = req.body?.state ?? (req.body && typeof req.body === 'object' ? req.body : null);
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
      return res.status(400).json({ error: 'Invalid app state payload' });
    }
    await ensureDataDir();

    let mergedState = incoming;
    try {
      const existingRaw = await fs.readFile(APP_STATE_FILE_PATH, 'utf-8');
      const existing = JSON.parse(existingRaw);
      if (existing && typeof existing === 'object') {
        const existingMinutes = Number(existing?.user?.totalFocusMinutes) || 0;
        const incomingMinutes = Number(incoming?.user?.totalFocusMinutes) || 0;
        // Never allow a fresh/unhydrated client session with 0m to wipe authentic existing user study hours & heatmap
        if (existingMinutes > 0 && incomingMinutes === 0) {
          mergedState = {
            ...incoming,
            user: {
              ...incoming.user,
              totalFocusMinutes: existingMinutes,
              totalSessions: Math.max(Number(incoming?.user?.totalSessions) || 0, Number(existing?.user?.totalSessions) || 0),
              coins: Math.max(Number(incoming?.user?.coins) || 0, Number(existing?.user?.coins) || 0),
              name: incoming.user?.name || existing.user?.name,
              avatarUrl: incoming.user?.avatarUrl || existing.user?.avatarUrl,
            },
            sessions: (Array.isArray(incoming.sessions) && incoming.sessions.length > 0) ? incoming.sessions : existing.sessions,
            userDailyStudyMap: {
              ...(existing.userDailyStudyMap || {}),
              ...(incoming.userDailyStudyMap || {}),
            },
          };
        }
      }
    } catch {
      // First save
    }

    await fs.writeFile(APP_STATE_FILE_PATH, JSON.stringify(mergedState, null, 2), 'utf-8');
    return res.json({ success: true });
  } catch (err) {
    console.error('Failed to save app state:', err);
    return res.status(500).json({ error: 'Failed to write app state' });
  }
});

// POST /api/reset-all-data - Reset persisted server JSON stores cleanly
app.post('/api/reset-all-data', requireAuthSession, async (req, res) => {
  try {
    const { members, state } = req.body || {};
    await ensureDataDir();
    if (Array.isArray(members)) {
      await fs.writeFile(DB_FILE_PATH, JSON.stringify(members, null, 2), 'utf-8');
    } else {
      await fs.writeFile(DB_FILE_PATH, '[]', 'utf-8');
    }
    if (state && typeof state === 'object') {
      await fs.writeFile(APP_STATE_FILE_PATH, JSON.stringify(state, null, 2), 'utf-8');
    } else {
      await fs.writeFile(APP_STATE_FILE_PATH, JSON.stringify({ resetAt: Date.now() }), 'utf-8');
    }
    return res.json({ success: true });
  } catch (err) {
    console.error('Failed to reset server data:', err);
    return res.status(500).json({ error: 'Failed to reset server data' });
  }
});

// Zero external AI APIs: all bots and study analytics run on pre-set local scripts ($0 cost).

if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true, allowedHosts: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
