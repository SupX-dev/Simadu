'use strict';

const authService = require('../services/authService.cjs');

/**
 * Controller auth: menghubungi service, menerjemahkan hasil ke respons HTTP.
 * Controller TIDAK menyentuh logika keamanan — hanya koordinasi lapisan.
 */
function login(req, res, next) {
  try {
    const result = authService.login(req.validated, req.clientIp);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

function me(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user,
      sesi: {
        role: req.session.role,
        expiresAt: new Date(req.session.expiresAt).toISOString()
      }
    }
  });
}

function logout(req, res) {
  const header = req.get('authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  authService.logout(token);
  return res.status(200).json({ success: true, data: { message: 'Sesi berhasil diakhiri.' } });
}

module.exports = { login, me, logout };
