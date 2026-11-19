'use strict';

const pengaduanService = require('../services/pengaduanService.cjs');

/**
 * Controller pengaduan: tipis — mengambil input dari req.validated,
 * memanggil service, dan memformat respons. Aturan akses ada di service.
 */
function list(req, res, next) {
  try {
    const filters = req.validated || {};
    const items = pengaduanService.list(req.user, filters);
    return res.status(200).json({
      success: true,
      data: items,
      meta: { total: items.length, role: req.user.role }
    });
  } catch (err) {
    return next(err);
  }
}

function detail(req, res, next) {
  try {
    const item = pengaduanService.getById(req.user, req.validated.id);
    return res.status(200).json({ success: true, data: item });
  } catch (err) {
    return next(err);
  }
}

function create(req, res, next) {
  try {
    const item = pengaduanService.create(req.user, req.validated);
    res.set('Location', `/api/pengaduan/${item.id}`);
    return res.status(201).json({ success: true, data: item });
  } catch (err) {
    return next(err);
  }
}

function update(req, res, next) {
  try {
    const item = pengaduanService.update(req.user, req.validated.id, req.validated);
    return res.status(200).json({ success: true, data: item });
  } catch (err) {
    return next(err);
  }
}

function updateStatus(req, res, next) {
  try {
    const item = pengaduanService.updateStatus(req.user, req.validated.id, req.validated.status);
    return res.status(200).json({ success: true, data: item });
  } catch (err) {
    return next(err);
  }
}

function remove(req, res, next) {
  try {
    pengaduanService.remove(req.user, req.validated.id);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, detail, create, update, updateStatus, remove };
