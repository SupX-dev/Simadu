'use strict';

/**
 * Tes fungsional & keamanan SIMADU API terhadap server yang sedang berjalan.
 * Tabel skenario menyesuaikan Soal 4 (12 skenario wajib) ditambah kasus
 * validasi/keamanan pendukung. Hasil ditulis ke docs/hasil-uji.json
 * (diganti langsung jika server di-restart: restart dulu sebelum capture ulang).
 */

const fs = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT = path.join(__dirname, '..', 'docs', 'hasil-uji.json');
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const SENSITIVE_KEYS = new Set(['password', 'token', 'accessToken', 'secret', 'apikey', 'api-key']);

function mask(value) {
  if (typeof value === 'string') return '***';
  if (typeof value === 'number' || typeof value === 'boolean') return '***';
  return '***';
}

function redact(obj) {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(redact);
  if (typeof obj === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(obj)) {
      const k = String(key).toLowerCase();
      out[key] = SENSITIVE_KEYS.has(k) ? '*** (disamarkan)' : redact(val);
    }
    return out;
  }
  return obj;
}

let passed = 0;
let failed = 0;
let tokenMahasiswa = null;
let tokenAdmin = null;
let newPengaduanId = null;

const cases = [];

function addCase({ no, scenario, expected, actual, pass, request, response }) {
  cases.push({
    no,
    scenario,
    expected,
    actual,
    pass,
    request: { method: request.method, path: request.path, headers: redact(request.headers || {}), body: redact(request.body || null) },
    response: { status: response.status, body: redact(response.body || null) }
  });
  if (pass) { passed += 1; console.log(`PASS | ${no} | ${scenario} | ${actual} (expected ${expected})`); }
  else { failed += 1; console.log(`FAIL | ${no} | ${scenario} | ${actual} (expected ${expected})`); }
}

async function req(method, path, body = null, headers = {}) {
  const init = { method, headers: { 'content-type': 'application/json', ...headers } };
  if (body !== null && body !== undefined) init.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, init);
  const text = await res.text();
  let bodyText;
  try { bodyText = text ? JSON.parse(text) : null; } catch (_) { bodyText = { raw: text.slice(0, 500) }; }
  return { status: res.status, body: bodyText, headers: Object.fromEntries(res.headers.entries()) };
}

(async () => {
  // ---------- Skenario 1-4: autentikasi ----------
  {
    const r = await req('POST', '/api/auth/login', { username: 'mahasiswa1', password: 'Mahasiswa#2026' });
    tokenMahasiswa = r.body.data && r.body.data.token ? r.body.data.token : null;
    addCase({ no: 1, scenario: 'Login dengan kredensial benar', expected: '200, token diterima', actual: `${r.status}`, pass: r.status === 200 && !!tokenMahasiswa, request: { method: 'POST', path: '/api/auth/login', headers: {}, body: { username: 'mahasiswa1', password: 'Mahasiswa#2026' } }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('POST', '/api/auth/login', { username: 'mahasiswa1', password: 'Salah12345' });
    addCase({ no: 2, scenario: 'Login dengan password salah', expected: '401', actual: `${r.status}`, pass: r.status === 401, request: { method: 'POST', path: '/api/auth/login', headers: {}, body: { username: 'mahasiswa1', password: 'Salah12345' } }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('GET', '/api/pengaduan');
    addCase({ no: 3, scenario: 'Akses endpoint terlindungi tanpa token', expected: '401', actual: `${r.status}`, pass: r.status === 401, request: { method: 'GET', path: '/api/pengaduan', headers: {}, body: null }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('GET', '/api/pengaduan', null, { authorization: 'Bearer token-tidak-valid-123' });
    addCase({ no: 4, scenario: 'Akses menggunakan token tidak valid', expected: '401', actual: `${r.status}`, pass: r.status === 401, request: { method: 'GET', path: '/api/pengaduan', headers: { authorization: 'Bearer ***' }, body: null }, response: { status: r.status, body: r.body } });
  }

  // ---------- Skenario 5-8: mahasiswa ----------
  {
    const r = await req('POST', '/api/pengaduan', { judul: 'Kondisi toilet gedung F rusak', kategori: 'Fasilitas', deskripsi: 'Toilet lantai 1 gedung F airnya tidak menyala.' }, { authorization: `Bearer ${tokenMahasiswa}` });
    newPengaduanId = r.body.data && r.body.data.id ? r.body.data.id : null;
    addCase({ no: 5, scenario: 'Mahasiswa membuat pengaduan valid', expected: '201', actual: `${r.status}`, pass: r.status === 201 && !!newPengaduanId, request: { method: 'POST', path: '/api/pengaduan', headers: { authorization: 'Bearer ***' }, body: { judul: 'Kondisi toilet gedung F rusak', kategori: 'Fasilitas', deskripsi: 'Toilet lantai 1 gedung F airnya tidak menyala.' } }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('GET', '/api/pengaduan', null, { authorization: `Bearer ${tokenMahasiswa}` });
    addCase({ no: 6, scenario: 'Mahasiswa membaca pengaduan sendiri', expected: '200', actual: `${r.status}`, pass: r.status === 200 && Array.isArray(r.body.data) && r.body.data.every((i) => i.mahasiswaId === 'MHS0001'), request: { method: 'GET', path: '/api/pengaduan', headers: { authorization: 'Bearer ***' }, body: null }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('GET', '/api/pengaduan/3', null, { authorization: `Bearer ${tokenMahasiswa}` });
    addCase({ no: 7, scenario: 'Mahasiswa mencoba membaca pengaduan orang lain', expected: '403', actual: `${r.status}`, pass: r.status === 403, request: { method: 'GET', path: '/api/pengaduan/3', headers: { authorization: 'Bearer ***' }, body: null }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('PATCH', `/api/pengaduan/${newPengaduanId}/status`, { status: 'diproses' }, { authorization: `Bearer ${tokenMahasiswa}` });
    addCase({ no: 8, scenario: 'Mahasiswa mengubah status pengaduan', expected: '403', actual: `${r.status}`, pass: r.status === 403, request: { method: 'PATCH', path: `/api/pengaduan/${newPengaduanId}/status`, headers: { authorization: 'Bearer ***' }, body: { status: 'diproses' } }, response: { status: r.status, body: r.body } });
  }

  // ---------- Skenario 9-12 ----------
  {
    const r = await req('POST', '/api/auth/login', { username: 'admin1', password: 'Admin#2026' });
    tokenAdmin = r.body.data && r.body.data.token ? r.body.data.token : null;
    const r2 = await req('GET', '/api/pengaduan', null, { authorization: `Bearer ${tokenAdmin}` });
    addCase({ no: 9, scenario: 'Admin melihat seluruh pengaduan', expected: '200', actual: `${r2.status}`, pass: r2.status === 200 && Array.isArray(r2.body.data) && r2.body.data.length >= 3, request: { method: 'GET', path: '/api/pengaduan', headers: { authorization: 'Bearer ***' }, body: null }, response: { status: r2.status, body: r2.body } });
  }
  {
    const r = await req('PATCH', `/api/pengaduan/${newPengaduanId}/status`, { status: 'diproses' }, { authorization: `Bearer ${tokenAdmin}` });
    addCase({ no: 10, scenario: 'Admin memperbarui status pengaduan', expected: '200', actual: `${r.status}`, pass: r.status === 200 && r.body.data && r.body.data.status === 'diproses', request: { method: 'PATCH', path: `/api/pengaduan/${newPengaduanId}/status`, headers: { authorization: 'Bearer ***' }, body: { status: 'diproses' } }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('POST', '/api/pengaduan', { judul: '', kategori: 'Fasilitas', deskripsi: 'Apa saja' }, { authorization: `Bearer ${tokenMahasiswa}` });
    addCase({ no: 11, scenario: 'Membuat pengaduan dengan field wajib kosong', expected: '400', actual: `${r.status}`, pass: r.status === 400 && r.body.error && r.body.error.code === 'VALIDATION_ERROR', request: { method: 'POST', path: '/api/pengaduan', headers: { authorization: 'Bearer ***' }, body: { judul: '', kategori: 'Fasilitas', deskripsi: 'Apa saja' } }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('GET', '/api/pengaduan/9999', null, { authorization: `Bearer ${tokenMahasiswa}` });
    addCase({ no: 12, scenario: 'Mengakses ID pengaduan yang tidak ditemukan', expected: '404', actual: `${r.status}`, pass: r.status === 404, request: { method: 'GET', path: '/api/pengaduan/9999', headers: { authorization: 'Bearer ***' }, body: null }, response: { status: r.status, body: r.body } });
  }

  // ---------- Kasus pendukung (validasi & keamanan) ----------
  {
    const r = await req('POST', '/api/pengaduan', { judul: 'Judul baik disini', kategori: 'Fasilitas', deskripsi: 'Deskripsi yang cukup panjang untuk lolos validasi.', sembarang: 1 }, { authorization: `Bearer ${tokenMahasiswa}` });
    addCase({ no: 13, scenario: 'Membuat pengaduan dengan field yang tidak diperbolehkan', expected: '400', actual: `${r.status}`, pass: r.status === 400 && r.body.error && r.body.error.code === 'VALIDATION_ERROR', request: { method: 'POST', path: '/api/pengaduan', headers: { authorization: 'Bearer ***' }, body: { judul: 'Judul baik disini', kategori: 'Fasilitas', deskripsi: 'Deskripsi yang cukup panjang untuk lolos validasi.', sembarang: 1 } }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('POST', '/api/pengaduan', { judul: 'X', kategori: 'Fasilitas', deskripsi: 'Y' }, { authorization: `Bearer ${tokenMahasiswa}`, 'content-type': 'text/plain' });
    addCase({ no: 14, scenario: 'Request dengan Content-Type bukan JSON', expected: '415', actual: `${r.status}`, pass: r.status === 415, request: { method: 'POST', path: '/api/pengaduan', headers: { authorization: 'Bearer ***' }, body: { judul: 'X', kategori: 'Fasilitas', deskripsi: 'Y' } }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('PUT', `/api/pengaduan/${newPengaduanId}`, { judul: 'Coba ubah setelah diproses', kategori: 'Fasilitas', deskripsi: 'Tidak boleh karena status sudah diproses' }, { authorization: `Bearer ${tokenMahasiswa}` });
    addCase({ no: 15, scenario: 'Mahasiswa mengubah pengaduan yang bukan status diajukan', expected: '403', actual: `${r.status}`, pass: r.status === 403, request: { method: 'PUT', path: `/api/pengaduan/${newPengaduanId}`, headers: { authorization: 'Bearer ***' }, body: { judul: 'Coba ubah setelah diproses', kategori: 'Fasilitas', deskripsi: 'Tidak boleh karena status sudah diproses' } }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('DELETE', `/api/pengaduan/${newPengaduanId}`, null, { authorization: `Bearer ${tokenAdmin}` });
    addCase({ no: 16, scenario: 'Admin mencoba menghapus pengaduan milik mahasiswa', expected: '403', actual: `${r.status}`, pass: r.status === 403, request: { method: 'DELETE', path: `/api/pengaduan/${newPengaduanId}`, headers: { authorization: 'Bearer ***' }, body: null }, response: { status: r.status, body: r.body } });
  }
  {
    const r = await req('GET', '/api/auth/me', null, { authorization: `Bearer ${tokenMahasiswa}` });
    addCase({ no: 17, scenario: 'Mahasiswa membaca profil sendiri via token', expected: '200', actual: `${r.status}`, pass: r.status === 200 && r.body.data && r.body.data.user && r.body.data.user.username === 'mahasiswa1', request: { method: 'GET', path: '/api/auth/me', headers: { authorization: 'Bearer ***' }, body: null }, response: { status: r.status, body: r.body } });
  }

  fs.writeFileSync(OUT, JSON.stringify({
    meta: {
      judul: 'Hasil Pengujian Fungsional dan Keamanan SIMADU API',
      tanggal: new Date().toISOString(),
      base: BASE,
      node: process.version,
      service: 'SIMADU API v1.0.0'
    },
    summary: { total: cases.length, passed, failed },
    cases
  }, null, 2), 'utf8');

  console.log(`\n------------------------------------------------------------`);
  console.log(`TOTAL ${cases.length} | PASS ${passed} | FAIL ${failed}`);
  console.log(`Berkas hasil: ${OUT}`);
  process.exit(failed > 0 ? 1 : 0);
})().catch((err) => {
  console.error('Test runner error:', err);
  process.exit(2);
});
