'use strict';

const crypto = require('node:crypto');
const config = require('../config.cjs');

/**
 * Repository: penyimpanan data pengguna (in-memory).
 * Password TIDAK pernah disimpan plaintext: yang disimpan adalah salt acak + hash scrypt.
 */

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHex) {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

const seedUsers = [
  {
    id: 'u-001',
    username: 'mahasiswa1',
    nama: 'Rani Putri',
    nim: 'MHS0001',
    role: 'mahasiswa',
    password: config.seedPasswords.mahasiswa1
  },
  {
    id: 'u-002',
    username: 'mahasiswa2',
    nama: 'Bagas Pratama',
    nim: 'MHS0002',
    role: 'mahasiswa',
    password: config.seedPasswords.mahasiswa2
  },
  {
    id: 'u-003',
    username: 'admin1',
    nama: 'Admin SIMADU',
    nim: null,
    role: 'admin',
    password: config.seedPasswords.admin1
  }
];

const users = seedUsers.map((user) => {
  const { salt, hash } = hashPassword(user.password);
  const { password, ...rest } = user;
  return {
    ...rest,
    // mahasiswaId = identitas pemilik yang dipakai pada resource pengaduan
    mahasiswaId: user.role === 'mahasiswa' ? user.nim : null,
    salt,
    passwordHash: hash,
    aktif: true
  };
});

// Salt/hash dummy untuk menyamakan waktu respons saat username tidak dikenal
const DUMMY = hashPassword(crypto.randomBytes(16).toString('hex'));

function findByUsername(username) {
  if (typeof username !== 'string') return null;
  const key = username.trim().toLowerCase();
  return users.find((u) => u.username.toLowerCase() === key) || null;
}

function findById(id) {
  return users.find((u) => u.id === id) || null;
}

/**
 * Verifikasi kredensial. Selalu menjalankan scrypt (termasuk untuk user tidak dikenal)
 * agar penyerang tidak bisa membedakan "username tidak ada" dari "password salah".
 */
function verifyCredentials(username, password) {
  const user = findByUsername(username);
  if (!user) {
    verifyPassword(password, DUMMY.salt, DUMMY.hash);
    return null;
  }
  const ok = verifyPassword(password, user.salt, user.passwordHash);
  return ok ? user : null;
}

/** Bentuk objek user yang aman dikirim ke client (tanpa hash/salt). */
function toPublic(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    nama: user.nama,
    role: user.role,
    mahasiswaId: user.mahasiswaId
  };
}

module.exports = { findByUsername, findById, verifyCredentials, toPublic, hashPassword, verifyPassword };
