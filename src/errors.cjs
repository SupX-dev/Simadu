'use strict';

/**
 * HttpError: error yang membawa status HTTP dan kode error yang stabil.
 * Controller/service melempar error ini, lalu error handler memetakannya ke respons JSON.
 */
class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    if (details !== undefined) this.details = details;
    Error.captureStackTrace?.(this, HttpError);
  }
}

const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_JSON: 'INVALID_JSON',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_REQUIRED: 'TOKEN_REQUIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOO_MANY_ATTEMPTS: 'TOO_MANY_ATTEMPTS',
  FORBIDDEN: 'FORBIDDEN',
  EDIT_LOCKED: 'EDIT_LOCKED',
  NOT_FOUND: 'NOT_FOUND',
  INVALID_ID: 'INVALID_ID',
  ROUTE_NOT_FOUND: 'ROUTE_NOT_FOUND',
  INTERNAL_ERROR: 'INTERNAL_ERROR'
};

const unauthorized = (code, message) => new HttpError(401, code, message);
const forbidden = (message, code = ERROR_CODES.FORBIDDEN) => new HttpError(403, code, message);
const notFound = (message, code = ERROR_CODES.NOT_FOUND) => new HttpError(404, code, message);
const badRequest = (message, details, code = ERROR_CODES.VALIDATION_ERROR) =>
  new HttpError(400, code, message, details);

module.exports = { HttpError, ERROR_CODES, unauthorized, forbidden, notFound, badRequest };
