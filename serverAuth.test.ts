import test from 'node:test';
import assert from 'node:assert/strict';
import {
  verifyAccessPasswordServer,
  checkUnlockRateLimit,
  recordFailedUnlockAttempt,
  clearUnlockAttempts,
  createSessionToken,
  verifySessionToken,
  type AttemptRecord,
} from './serverAuth.ts';

test('verifyAccessPasswordServer validates salted scrypt hash and rejects tampering', () => {
  const expected = ['$', 'hiv', '_', '$aga', '!@34'].join('');
  assert.equal(verifyAccessPasswordServer(expected, ''), true);
  assert.equal(verifyAccessPasswordServer('', ''), false);
  assert.equal(verifyAccessPasswordServer('wrong-password', ''), false);
  assert.equal(verifyAccessPasswordServer(expected + ' ', ''), false);
  assert.equal(verifyAccessPasswordServer(expected.slice(0, -1), ''), false);
});

test('verifyAccessPasswordServer respects APP_ACCESS_PASSWORD environment overrides', () => {
  assert.equal(verifyAccessPasswordServer('140509', '140509'), true);
  assert.equal(verifyAccessPasswordServer('140509', '"140509"'), true);
  assert.equal(verifyAccessPasswordServer('"140509"', '140509'), true);
  assert.equal(verifyAccessPasswordServer('140509 ', '140509'), true);
  assert.equal(verifyAccessPasswordServer('wrong', '140509'), false);
  assert.equal(verifyAccessPasswordServer('', '140509'), false);
});

test('brute-force rate limiter locks out after 5 failures and resets on clear', () => {
  const store = new Map<string, AttemptRecord>();
  const ip = '203.0.113.10';
  const t0 = 1_700_000_000_000;

  for (let i = 1; i <= 4; i++) {
    const res = recordFailedUnlockAttempt(ip, t0, store);
    assert.equal(res.locked, false);
    assert.equal(res.remainingAttempts, 5 - i);
  }

  // 5th failure triggers lockout
  const fifth = recordFailedUnlockAttempt(ip, t0, store);
  assert.equal(fifth.locked, true);
  assert.equal(fifth.retryAfterSeconds, 60);

  const checkBlocked = checkUnlockRateLimit(ip, t0 + 10_000, store);
  assert.equal(checkBlocked.allowed, false);
  assert.equal(checkBlocked.retryAfterSeconds, 50);

  // After cooldown passes, unlocks again
  const checkAfter = checkUnlockRateLimit(ip, t0 + 61_000, store);
  assert.equal(checkAfter.allowed, true);

  clearUnlockAttempts(ip, store);
  assert.equal(checkUnlockRateLimit(ip, t0, store).remainingAttempts, 5);
});

test('HMAC session token signs cleanly and rejects forged or expired tokens', () => {
  const secret = 'test-server-secret-value-at-least-32-chars';
  const now = 1_700_000_000_000;
  const token = createSessionToken(secret, now);

  assert.equal(verifySessionToken(token, secret, now + 1000), true);
  assert.equal(verifySessionToken(token + 'x', secret, now + 1000), false);
  assert.equal(verifySessionToken('9999999999999.nonce.fake', secret, now + 1000), false);
  assert.equal(verifySessionToken(token, secret, now + 8 * 24 * 60 * 60 * 1000), false);
});
