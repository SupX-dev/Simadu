'use strict';

/**
 * Repository: penyimpanan data pengaduan (in-memory array).
 * Lapisan ini hanya berurusan dengan data (CRUD), tanpa aturan bisnis/HTTP.
 */

let sequence = 0;

const pengaduan = [
  {
    mahasiswaId: 'MHS0001',
    judul: 'AC ruang kelas 203 tidak berfungsi',
    kategori: 'Fasilitas',
    deskripsi:
      'AC di ruang 203 sudah dua minggu tidak dingin sehingga kegiatan belajar mengajar terganggu.',
    status: 'diajukan',
    createdAt: '2026-11-10T02:15:00.000Z'
  },
  {
    mahasiswaId: 'MHS0001',
    judul: 'Nilai mata kuliah Basis Data belum muncul',
    kategori: 'Akademik',
    deskripsi:
      'Nilai UTS Basis Data belum tampil di portal akademik padahal sudah diumumkan oleh dosen.',
    status: 'diproses',
    createdAt: '2026-11-12T04:40:00.000Z'
  },
  {
    mahasiswaId: 'MHS0002',
    judul: 'WiFi lantai 2 gedung TI sering terputus',
    kategori: 'TI',
    deskripsi:
      'Koneksi WiFi di lantai 2 gedung TI terputus setiap 10 menit sehingga praktikum daring gagal.',
    status: 'selesai',
    createdAt: '2026-11-08T01:05:00.000Z'
  }
].map((item) => {
  sequence += 1;
  return {
    id: sequence,
    ...item,
    updatedAt: item.createdAt
  };
});

function clone(item) {
  return item ? { ...item } : null;
}

function list({ mahasiswaId, status, kategori } = {}) {
  return pengaduan
    .filter((item) => (mahasiswaId ? item.mahasiswaId === mahasiswaId : true))
    .filter((item) => (status ? item.status === status : true))
    .filter((item) => (kategori ? item.kategori === kategori : true))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    .map(clone);
}

function findById(id) {
  return clone(pengaduan.find((item) => item.id === id));
}

function create(data) {
  sequence += 1;
  const now = new Date().toISOString();
  const item = {
    id: sequence,
    mahasiswaId: data.mahasiswaId,
    judul: data.judul,
    kategori: data.kategori,
    deskripsi: data.deskripsi,
    status: 'diajukan',
    createdAt: now,
    updatedAt: now
  };
  pengaduan.push(item);
  return clone(item);
}

function update(id, patch) {
  const index = pengaduan.findIndex((item) => item.id === id);
  if (index === -1) return null;
  const current = pengaduan[index];
  const next = {
    ...current,
    ...patch,
    id: current.id, // id tidak boleh berubah
    mahasiswaId: current.mahasiswaId, // identitas pemilik tidak boleh diubah siapa pun
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString()
  };
  pengaduan[index] = next;
  return clone(next);
}

function remove(id) {
  const index = pengaduan.findIndex((item) => item.id === id);
  if (index === -1) return false;
  pengaduan.splice(index, 1);
  return true;
}

module.exports = { list, findById, create, update, remove };
