'use strict';

const repository = require('../repositories/pengaduanRepository.cjs');
const { ERROR_CODES, forbidden, notFound } = require('../errors.cjs');

/**
 * Service: aturan bisnis pengaduan.
 * Semua keputusan otorisasi tingkat objek (kepemilikan) dan aturan status ada di sini,
 * sehingga controller tetap tipis dan aturan tidak tersebar di route.
 */

const EDITABLE_STATUS = 'diajukan';

function isAdmin(user) {
  return user.role === 'admin';
}

function isOwner(user, item) {
  return item.mahasiswaId === user.mahasiswaId;
}

function assertCanRead(user, item) {
  if (isAdmin(user)) return;
  if (!isOwner(user, item)) {
    throw forbidden('Anda tidak memiliki akses ke pengaduan milik mahasiswa lain.');
  }
}

/** Daftar pengaduan sesuai hak akses: mahasiswa hanya miliknya, admin melihat semua. */
function list(user, filters = {}) {
  return repository.list({
    mahasiswaId: isAdmin(user) ? undefined : user.mahasiswaId,
    status: filters.status,
    kategori: filters.kategori
  });
}

function getById(user, id) {
  const item = repository.findById(id);
  if (!item) throw notFound('Pengaduan tidak ditemukan.', ERROR_CODES.NOT_FOUND);
  assertCanRead(user, item);
  return item;
}

/** Hanya mahasiswa yang boleh membuat pengaduan; pemilik diambil dari token, bukan dari body. */
function create(user, payload) {
  if (isAdmin(user)) {
    throw forbidden('Administrator tidak memiliki hak untuk membuat pengaduan.');
  }
  if (!user.mahasiswaId) {
    throw forbidden('Akun ini tidak terhubung dengan data mahasiswa.');
  }
  return repository.create({
    mahasiswaId: user.mahasiswaId,
    judul: payload.judul,
    kategori: payload.kategori,
    deskripsi: payload.deskripsi
  });
}

/** Ubah judul/kategori/deskripsi: hanya pemilik, dan hanya selama status 'diajukan'. */
function update(user, id, payload) {
  const item = repository.findById(id);
  if (!item) throw notFound('Pengaduan tidak ditemukan.', ERROR_CODES.NOT_FOUND);
  if (!isOwner(user, item)) {
    throw forbidden('Anda hanya dapat mengubah pengaduan milik sendiri.');
  }
  if (item.status !== EDITABLE_STATUS) {
    throw forbidden('Pengaduan hanya dapat diubah selama berstatus "diajukan".', ERROR_CODES.EDIT_LOCKED);
  }
  return repository.update(id, {
    judul: payload.judul,
    kategori: payload.kategori,
    deskripsi: payload.deskripsi
  });
}

/** Ubah status: hanya administrator. */
function updateStatus(user, id, status) {
  if (!isAdmin(user)) {
    throw forbidden('Hanya administrator yang dapat mengubah status pengaduan.');
  }
  const item = repository.findById(id);
  if (!item) throw notFound('Pengaduan tidak ditemukan.', ERROR_CODES.NOT_FOUND);
  return repository.update(id, { status });
}

/** Hapus: hanya pemilik, dan hanya selama status 'diajukan'. */
function remove(user, id) {
  const item = repository.findById(id);
  if (!item) throw notFound('Pengaduan tidak ditemukan.', ERROR_CODES.NOT_FOUND);
  if (!isOwner(user, item)) {
    throw forbidden('Anda hanya dapat menghapus pengaduan milik sendiri.');
  }
  if (item.status !== EDITABLE_STATUS) {
    throw forbidden('Pengaduan hanya dapat dihapus selama berstatus "diajukan".', ERROR_CODES.EDIT_LOCKED);
  }
  repository.remove(id);
  return true;
}

module.exports = { list, getById, create, update, updateStatus, remove };
