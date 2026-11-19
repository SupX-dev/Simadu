'use strict';

const express = require('express');
const pengaduanController = require('../controllers/pengaduanController.cjs');
const { requireAuth, requireRole } = require('../middleware/auth.cjs');
const {
  requireJsonBody,
  validateCreatePengaduan,
  validateUpdatePengaduan,
  validateStatusPatch,
  validateListQuery,
  parseId
} = require('../middleware/validation.cjs');

/**
 * Router pengaduan: /api/pengaduan
 * Semua route butuh Bearer token (requireAuth) sebelum controller dijalankan.
 * Pembatasan peran/kepemilikan diterapkan di service (pengaduanService).
 */
const router = express.Router();

router.get('/', requireAuth, validateListQuery, pengaduanController.list);
router.get('/:id', requireAuth, parseId, pengaduanController.detail);

router.post(
  '/',
  requireAuth,
  requireRole('mahasiswa'),
  requireJsonBody,
  validateCreatePengaduan,
  pengaduanController.create
);

router.put(
  '/:id',
  requireAuth,
  parseId,
  requireJsonBody,
  validateUpdatePengaduan,
  pengaduanController.update
);

router.patch(
  '/:id/status',
  requireAuth,
  parseId,
  requireJsonBody,
  validateStatusPatch,
  pengaduanController.updateStatus
);

router.delete('/:id', requireAuth, parseId, pengaduanController.remove);

module.exports = router;
