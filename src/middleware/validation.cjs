'use strict';

const { HttpError, ERROR_CODES, badRequest } = require('../errors.cjs');

/**
 * Middleware validasi request.
 * Prinsip: allow-list field, penolakan field tak dikenal, dan validasi tipe/range.
 * Hasil validasi disimpan di req.validated agar controller tidak mengolah body mentah.
 */

const KATEGORI = ['Fasilitas', 'Akademik', 'TI'];
const STATUS = ['diajukan', 'diproses', 'selesai'];

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Menolak content-type selain application/json pada operasi yang mengirim body. */
function requireJsonBody(req, res, next) {
  const contentType = (req.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (contentType && contentType !== 'application/json') {
    return next(new HttpError(415, ERROR_CODES.UNSUPPORTED_MEDIA_TYPE, 'Content-Type harus application/json.'));
  }
  return next();
}

function rejectUnknownFields(body, allowed) {
  const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
  if (unknown.length === 0) return;
  throw badRequest(`Field tidak diperbolehkan: ${unknown.join(', ')}.`, unknown.map((field) => ({
    field,
    message: 'Field tidak diperbolehkan oleh API.'
  })));
}

function readString(body, field, { required, min, max }) {
  const raw = body[field];
  if (raw === undefined || raw === null) {
    if (required) throw badRequest(`Field "${field}" wajib diisi.`, [{ field, message: 'Field wajib diisi.' }]);
    return undefined;
  }
  if (typeof raw !== 'string') {
    throw badRequest(`Field "${field}" harus berupa string.`, [{ field, message: 'Tipe data harus string.' }]);
  }
  const value = raw.trim();
  if (required && value.length === 0) {
    throw badRequest(`Field "${field}" tidak boleh kosong.`, [{ field, message: 'Field tidak boleh kosong.' }]);
  }
  if (min !== undefined && value.length < min) {
    throw badRequest(`Field "${field}" minimal ${min} karakter.`, [{ field, message: `Minimal ${min} karakter.` }]);
  }
  if (max !== undefined && value.length > max) {
    throw badRequest(`Field "${field}" maksimal ${max} karakter.`, [{ field, message: `Maksimal ${max} karakter.` }]);
  }
  return value;
}

function validateLogin(req, res, next) {
  if (!isPlainObject(req.body)) return next(badRequest('Body harus berupa objek JSON.'));
  rejectUnknownFields(req.body, ['username', 'password']);
  const username = readString(req.body, 'username', { required: true, min: 3, max: 50 });
  const password = readString(req.body, 'password', { required: true, min: 1, max: 200 });
  req.validated = { username, password };
  return next();
}

function validateCreatePengaduan(req, res, next) {
  if (!isPlainObject(req.body)) return next(badRequest('Body harus berupa objek JSON.'));
  rejectUnknownFields(req.body, ['judul', 'kategori', 'deskripsi']);

  // Kumpulkan semua kesalahan sekaligus agar client menerima umpan balik lengkap
  const errors = [];
  let judul;
  let deskripsi;
  try {
    judul = readString(req.body, 'judul', { required: true, min: 5, max: 120 });
  } catch (err) {
    errors.push(...(err.details || []));
  }
  try {
    deskripsi = readString(req.body, 'deskripsi', { required: true, min: 10, max: 2000 });
  } catch (err) {
    errors.push(...(err.details || []));
  }

  const kategori = req.body.kategori;
  if (typeof kategori !== 'string' || !KATEGORI.includes(kategori)) {
    errors.push({ field: 'kategori', message: `Kategori harus salah satu dari: ${KATEGORI.join(', ')}.` });
  }

  if (errors.length > 0) {
    return next(badRequest('Input tidak valid.', errors));
  }

  req.validated = { ...(req.validated || {}), judul, kategori, deskripsi };
  return next();
}

function validateUpdatePengaduan(req, res, next) {
  if (!isPlainObject(req.body)) return next(badRequest('Body harus berupa objek JSON.'));
  rejectUnknownFields(req.body, ['judul', 'kategori', 'deskripsi']);
  if (Object.keys(req.body).length === 0) {
    return next(badRequest('Minimal satu field (judul, kategori, deskripsi) wajib dikirim.', []));
  }

  const errors = [];
  let judul;
  let kategori;
  let deskripsi;
  try {
    judul = readString(req.body, 'judul', { required: false, min: 5, max: 120 });
  } catch (err) {
    errors.push(...(err.details || []));
  }
  if (req.body.kategori !== undefined) {
    if (typeof req.body.kategori !== 'string' || !KATEGORI.includes(req.body.kategori)) {
      errors.push({ field: 'kategori', message: `Kategori harus salah satu dari: ${KATEGORI.join(', ')}.` });
    } else {
      kategori = req.body.kategori;
    }
  }
  try {
    deskripsi = readString(req.body, 'deskripsi', { required: false, min: 10, max: 2000 });
  } catch (err) {
    errors.push(...(err.details || []));
  }

  if (errors.length > 0) {
    return next(badRequest('Input tidak valid.', errors));
  }

  req.validated = { ...(req.validated || {}), judul, kategori, deskripsi };
  return next();
}

function validateStatusPatch(req, res, next) {
  if (!isPlainObject(req.body)) return next(badRequest('Body harus berupa objek JSON.'));
  rejectUnknownFields(req.body, ['status']);
  const status = readString(req.body, 'status', { required: true, min: 1, max: 20 });
  if (!STATUS.includes(status)) {
    return next(badRequest(`Status harus salah satu dari: ${STATUS.join(', ')}.`, [
      { field: 'status', message: `Status harus salah satu dari: ${STATUS.join(', ')}.` }
    ]));
  }
  req.validated = { ...(req.validated || {}), status };
  return next();
}

function validateListQuery(req, res, next) {
  const { status, kategori } = req.query;
  if (status !== undefined && !STATUS.includes(status)) {
    return next(badRequest(`Filter status harus salah satu dari: ${STATUS.join(', ')}.`));
  }
  if (kategori !== undefined && !KATEGORI.includes(kategori)) {
    return next(badRequest(`Filter kategori harus salah satu dari: ${KATEGORI.join(', ')}.`));
  }
  req.validated = { ...(req.validated || {}), status, kategori };
  return next();
}

/** ID path parameter harus bilangan bulat positif. */
function parseId(req, res, next) {
  const raw = req.params.id;
  if (!/^\d+$/.test(raw) || Number(raw) <= 0) {
    return next(badRequest('ID pengaduan tidak valid. ID harus bilangan bulat positif.', [
      { field: 'id', message: 'Format ID tidak valid.' }
    ], ERROR_CODES.INVALID_ID));
  }
  req.validated = { ...(req.validated || {}), id: Number(raw) };
  return next();
}

module.exports = {
  KATEGORI,
  STATUS,
  requireJsonBody,
  validateLogin,
  validateCreatePengaduan,
  validateUpdatePengaduan,
  validateStatusPatch,
  validateListQuery,
  parseId
};
