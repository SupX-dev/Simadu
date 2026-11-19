'use strict';

/**
 * Konfigurasi terpusat SIMADU API.
 * Nilai diambil dari environment variable (.env) dengan default aman untuk lab lokal.
 */
const config = {
  env: process.env.NODE_ENV || 'development',
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 3000),

  // Keamanan token
  tokenTtlMinutes: Number(process.env.TOKEN_TTL_MINUTES || 60),
  tokenBytes: 32,

  // Throttle login (percobaan gagal per IP dalam satu jendela waktu)
  loginMaxAttempts: Number(process.env.LOGIN_MAX_FAILED || 5),
  loginWindowMs: Number(process.env.LOGIN_WINDOW_MS || 60 * 1000),

  // Batas ukuran body JSON
  jsonBodyLimit: process.env.JSON_BODY_LIMIT || '16kb',

  // Password akun demo (hanya dipakai saat seeding di memori, tidak pernah disimpan plaintext)
  seedPasswords: {
    mahasiswa1: process.env.SEED_PASSWORD_MAHASISWA1 || 'Mahasiswa#2026',
    mahasiswa2: process.env.SEED_PASSWORD_MAHASISWA2 || 'Mahasiswa#2027',
    admin1: process.env.SEED_PASSWORD_ADMIN1 || 'Admin#2026'
  }
};

module.exports = config;
