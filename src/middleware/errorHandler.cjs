'use strict';

const { HttpError, ERROR_CODES } = require('../errors.cjs');

/**
 * Error handling terpusat.
 * - HttpError -> respons terstruktur dengan status/kode yang diinginkan.
 * - Error body-parser -> 400/413/415.
 * - Error lain -> 500 generik; detail stack HANYA dicatat di sisi server,
 *   tidak pernah dikirim ke client (tidak membocorkan informasi internal).
 */

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: ERROR_CODES.ROUTE_NOT_FOUND,
      message: `Rute ${req.method} ${req.originalUrl} tidak ditemukan.`
    }
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    const error = { code: err.code, message: err.message };
    if (err.details) error.details = err.details;
    if (err.retryAfter) {
      res.set('Retry-After', String(err.retryAfter));
      error.retryAfter = err.retryAfter;
    }
    return res.status(err.status).json({ success: false, error });
  }

  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      success: false,
      error: { code: ERROR_CODES.INVALID_JSON, message: 'Body JSON tidak valid.' }
    });
  }

  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({
      success: false,
      error: { code: ERROR_CODES.PAYLOAD_TOO_LARGE, message: 'Body terlalu besar.' }
    });
  }

  if (err?.status === 415 || err?.type === 'charset.unsupported') {
    return res.status(415).json({
      success: false,
      error: { code: ERROR_CODES.UNSUPPORTED_MEDIA_TYPE, message: 'Content-Type tidak didukung.' }
    });
  }

  // Catat di server untuk diagnosa, kirim pesan generik ke client
  console.error('[simadu-api] internal error:', err?.stack || err);
  return res.status(500).json({
    success: false,
    error: { code: ERROR_CODES.INTERNAL_ERROR, message: 'Terjadi kesalahan internal server.' }
  });
}

module.exports = { notFoundHandler, errorHandler };
