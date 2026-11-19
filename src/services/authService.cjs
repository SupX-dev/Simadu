'use strict';

const crypto = require('node:crypto');
const config = require('../config.cjs');
const userRepository = require('../repositories/userRepository.cjs');
const { HttpError, ERROR_CODES, unauthorized } = require('../errors.cjs');

/**
 * Service: autentikasi.
 * - Password diverifikasi dengan scrypt (lihat userRepository).
 * - Token opaque acak (bukan JWT), hanya digest SHA-256 yang disimpan di server.
 * - Setiap token punya masa berlaku (default 60 menit) dan diperiksa setiap request.
 */

const sessions = new Map(); // sha256(token) -> { userId, username, role, expiresAt }
const loginFailures = new Map(); // ip -> { count, windowStart }

function digest(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function purgeExpired(now = Date.now()) {
  for (const [key, session] of sessions.entries()) {
    if (session.expiresAt <= now) sessions.delete(key);
  }
}

function issueToken(user) {
  purgeExpired();
  const token = crypto.randomBytes(config.tokenBytes).toString('hex');
  const ttlMs = config.tokenTtlMinutes * 60 * 1000;
  const expiresAt = Date.now() + ttlMs;

  sessions.set(digest(token), {
    userId: user.id,
    username: user.username,
    role: user.role,
    mahasiswaId: user.mahasiswaId,
    expiresAt
  });

  return {
    token,
    tokenType: 'Bearer',
    expiresIn: Math.floor(ttlMs / 1000),
    expiresAt: new Date(expiresAt).toISOString()
  };
}

/* ------------------------- throttle login gagal ------------------------- */

function checkThrottle(ip) {
  const entry = loginFailures.get(ip);
  if (!entry) return;
  const now = Date.now();
  if (now - entry.windowStart > config.loginWindowMs) {
    loginFailures.delete(ip);
    return;
  }
  if (entry.count >= config.loginMaxAttempts) {
    const retryAfter = Math.ceil((entry.windowStart + config.loginWindowMs - now) / 1000);
    const err = new HttpError(429, ERROR_CODES.TOO_MANY_ATTEMPTS, 'Terlalu banyak percobaan login. Coba lagi nanti.');
    err.retryAfter = retryAfter;
    throw err;
  }
}

function recordFailure(ip) {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || now - entry.windowStart > config.loginWindowMs) {
    loginFailures.set(ip, { count: 1, windowStart: now });
    return;
  }
  entry.count += 1;
}

function resetFailures(ip) {
  loginFailures.delete(ip);
}

/* ------------------------------ use cases ------------------------------ */

function login({ username, password }, ip = 'unknown') {
  checkThrottle(ip);
  const user = userRepository.verifyCredentials(username, password);
  if (!user) {
    recordFailure(ip);
    // Pesan generik: tidak mengungkap apakah username ada atau tidak
    throw unauthorized(ERROR_CODES.INVALID_CREDENTIALS, 'Username atau password salah.');
  }
  resetFailures(ip);
  const session = issueToken(user);
  return { ...session, user: userRepository.toPublic(user) };
}

function authenticate(rawToken) {
  if (!rawToken) {
    throw unauthorized(ERROR_CODES.TOKEN_REQUIRED, 'Token Bearer wajib disertakan.');
  }
  const session = sessions.get(digest(rawToken));
  if (!session) {
    throw unauthorized(ERROR_CODES.INVALID_TOKEN, 'Token tidak valid atau sudah kedaluwarsa.');
  }
  if (session.expiresAt <= Date.now()) {
    sessions.delete(digest(rawToken));
    throw unauthorized(ERROR_CODES.INVALID_TOKEN, 'Token tidak valid atau sudah kedaluwarsa.');
  }
  const user = userRepository.findById(session.userId);
  if (!user || !user.aktif) {
    sessions.delete(digest(rawToken));
    throw unauthorized(ERROR_CODES.INVALID_TOKEN, 'Token tidak valid atau sudah kedaluwarsa.');
  }
  return { user: userRepository.toPublic(user), session };
}

function logout(rawToken) {
  if (!rawToken) return false;
  return sessions.delete(digest(rawToken));
}

function stats() {
  purgeExpired();
  return { activeSessions: sessions.size, trackedIps: loginFailures.size };
}

module.exports = { login, authenticate, logout, stats };
