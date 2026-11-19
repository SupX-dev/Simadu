'use strict';

/**
 * Header keamanan dasar (tanpa dependensi tambahan).
 * Header ini tidak menggantikan TLS, tetapi mengurangi risiko sniffing/clickjacking.
 */
function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('Cache-Control', 'no-store');
  return next();
}

module.exports = securityHeaders;
