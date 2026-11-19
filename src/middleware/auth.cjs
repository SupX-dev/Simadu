'use strict';

const authService = require('../services/authService.cjs');
const { HttpError, ERROR_CODES, unauthorized, forbidden } = require('../errors.cjs');

/**
 * Middleware autentikasi & otorisasi.
 * - requireAuth: memastikan header Authorization: Bearer <token> ada dan token valid (belum kedaluwarsa).
 * - requireRole: membatasi endpoint berdasarkan peran (dipakai SETELAH requireAuth).
 */

const BEARER_PATTERN = /^Bearer\s+([A-Za-z0-9\-._~+/]+=*)$/i;

function requireAuth(req, res, next) {
  const header = req.get('authorization');

  if (!header) {
    return next(unauthorized(ERROR_CODES.TOKEN_REQUIRED, 'Token Bearer wajib disertakan pada header Authorization.'));
  }

  const match = BEARER_PATTERN.exec(header.trim());
  if (!match) {
    return next(unauthorized(ERROR_CODES.INVALID_TOKEN, 'Format token tidak valid. Gunakan "Authorization: Bearer <token>".'));
  }

  try {
    const { user, session } = authService.authenticate(match[1]);
    req.user = user; // identitas publik dari token
    req.session = session;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(...roles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return next(unauthorized(ERROR_CODES.TOKEN_REQUIRED, 'Token Bearer wajib disertakan pada header Authorization.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(forbidden(`Akses hanya untuk peran: ${roles.join(', ')}.`, ERROR_CODES.FORBIDDEN));
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
