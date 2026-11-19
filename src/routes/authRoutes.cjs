'use strict';

const express = require('express');
const authController = require('../controllers/authController.cjs');
const { requireAuth } = require('../middleware/auth.cjs');
const { requireJsonBody, validateLogin } = require('../middleware/validation.cjs');

/**
 * Router auth: /api/auth
 * POST /login  -> public
 * GET  /me     -> butuh Bearer token
 * POST /logout  -> butuh Bearer token
 */
const router = express.Router();

router.post('/login', requireJsonBody, validateLogin, authController.login);
router.get('/me', requireAuth, authController.me);
router.post('/logout', requireAuth, requireJsonBody, authController.logout);

module.exports = router;
