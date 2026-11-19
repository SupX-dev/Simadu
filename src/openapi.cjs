'use strict';

/**
 * Spesifikasi OpenAPI 3.1 untuk SIMADU API.
 * Sumber kebenaran tunggal: dipakai oleh Swagger UI (/docs), endpoint /openapi.json,
 * dan ditulis ke docs/openapi.json oleh scripts/generate-openapi.cjs.
 */

const errorSchema = {
  type: 'object',
  required: ['success', 'error'],
  properties: {
    success: { type: 'boolean', enum: [false] },
    error: {
      type: 'object',
      required: ['code', 'message'],
      properties: {
        code: { type: 'string', example: 'VALIDATION_ERROR' },
        message: { type: 'string' },
        details: {
          type: 'array',
          items: {
            type: 'object',
            properties: { field: { type: 'string' }, message: { type: 'string' } }
          }
        },
        retryAfter: { type: 'integer' }
      }
    }
  }
};

const pengaduanSchema = {
  type: 'object',
  required: ['id', 'mahasiswaId', 'judul', 'kategori', 'deskripsi', 'status', 'createdAt'],
  properties: {
    id: { type: 'integer', description: 'Identitas unik pengaduan (dibuat server)', example: 1 },
    mahasiswaId: {
      type: 'string',
      description: 'Identitas pemilik, berasal dari token autentikasi — bukan dari body request',
      example: 'MHS0001'
    },
    judul: { type: 'string', minLength: 5, maxLength: 120, example: 'AC ruang kelas 203 tidak berfungsi' },
    kategori: { type: 'string', enum: ['Fasilitas', 'Akademik', 'TI'] },
    deskripsi: { type: 'string', minLength: 10, maxLength: 2000 },
    status: { type: 'string', enum: ['diajukan', 'diproses', 'selesai'] },
    createdAt: { type: 'string', format: 'date-time', example: '2026-11-10T02:15:00.000Z' },
    updatedAt: { type: 'string', format: 'date-time' }
  }
};

const pengaduanCreateSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['judul', 'kategori', 'deskripsi'],
  properties: {
    judul: { type: 'string', minLength: 5, maxLength: 120 },
    kategori: { type: 'string', enum: ['Fasilitas', 'Akademik', 'TI'] },
    deskripsi: { type: 'string', minLength: 10, maxLength: 2000 }
  },
  description:
    'id, mahasiswaId, status dan createdAt TIDAK boleh dikirim client; identitas pemilik diambil dari token.'
};

const pengaduanUpdateSchema = {
  type: 'object',
  additionalProperties: false,
  minProperties: 1,
  properties: {
    judul: { type: 'string', minLength: 5, maxLength: 120 },
    kategori: { type: 'string', enum: ['Fasilitas', 'Akademik', 'TI'] },
    deskripsi: { type: 'string', minLength: 10, maxLength: 2000 }
  }
};

const statusUpdateSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['status'],
  properties: { status: { type: 'string', enum: ['diajukan', 'diproses', 'selesai'] } }
};

const loginRequestSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['username', 'password'],
  properties: {
    username: { type: 'string', minLength: 3, maxLength: 50, example: 'mahasiswa1' },
    password: { type: 'string', minLength: 1, maxLength: 200 }
  }
};

const loginResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean', enum: [true] },
    data: {
      type: 'object',
      required: ['token', 'tokenType', 'expiresIn', 'expiresAt', 'user'],
      properties: {
        token: { type: 'string', description: 'Token opaque acak 64 hex, unik per sesi' },
        tokenType: { type: 'string', enum: ['Bearer'] },
        expiresIn: { type: 'integer', description: 'Masa berlaku dalam detik', example: 3600 },
        expiresAt: { type: 'string', format: 'date-time' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            username: { type: 'string' },
            nama: { type: 'string' },
            role: { type: 'string', enum: ['mahasiswa', 'admin'] },
            mahasiswaId: { type: 'string', nullable: true }
          }
        }
      }
    }
  }
};

const responses = (extra = {}) => ({
  '400': { description: 'Input tidak valid (field kosong, tipe salah, field tak dikenal)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '401': { description: 'Belum terautentikasi: token tidak ada, salah format, tidak valid, atau kedaluwarsa', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '403': { description: 'Terotentikasi tetapi peran/kepemilikan tidak diizinkan', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '404': { description: 'Resource tidak ditemukan', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '415': { description: 'Content-Type bukan application/json', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '500': { description: 'Kesalahan internal (pesan generik)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  ...extra
});

const spec = {
  openapi: '3.1.0',
  info: {
    title: 'SIMADU API',
    version: '1.0.0',
    description:
      'REST API Sistem Layanan Informasi dan Pengaduan Mahasiswa (SIMADU). ' +
      'Dua aktor: Mahasiswa dan Administrator. ' +
      'Autentikasi menggunakan Bearer token opaque; otorisasi memakai matriks peran + kepemilikan data. ' +
      'Semua id dan identitas pemilik ditentukan oleh server, bukan oleh client.',
    contact: { name: 'Tim Pengembang SIMADU', email: 'simadu@example.ac.id' }
  },
  servers: [{ url: 'http://127.0.0.1:3000', description: 'Server lokal lab' }],
  security: [{ BearerAuth: [] }],
  tags: [
    { name: 'Auth', description: 'Autentikasi pengguna (login, profil, logout)' },
    { name: 'Pengaduan', description: 'Resource pengaduan dengan kontrol peran dan kepemilikan' }
  ],
  paths: {
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Autentikasi pengguna',
        description:
          'Mengembalikan Bearer token acak dengan masa berlaku terbatas. Password disimpan berupa hash scrypt di server. ' +
          'Gagal login menghasilkan 401 tanpa membedakan username/password. Percobaan gagal berlebih dikenakan 429.',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } }
        },
        responses: {
          '200': { description: 'Berhasil — token diterima', content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } } },
          ...responses({
            '429': { description: 'Terlalu banyak percobaan login (rate limit)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          })
        }
      }
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Ambil identitas dari token yang sedang aktif',
        responses: {
          '200': { description: 'Berhasil', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'object' } } } } } },
          ...responses()
        }
      }
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Akhiri sesi (mencabut token di sisi server)',
        responses: {
          '200': { description: 'Sesi dicabut' },
          ...responses()
        }
      }
    },
    '/api/pengaduan': {
      get: {
        tags: ['Pengaduan'],
        summary: 'Ambil daftar pengaduan sesuai hak akses',
        description: 'Mahasiswa hanya melihat pengaduan miliknya; administrator melihat seluruh data.',
        parameters: [
          { name: 'status', in: 'query', required: false, schema: { type: 'string', enum: ['diajukan', 'diproses', 'selesai'] } },
          { name: 'kategori', in: 'query', required: false, schema: { type: 'string', enum: ['Fasilitas', 'Akademik', 'TI'] } }
        ],
        responses: {
          '200': {
            description: 'Berhasil',
            content: { 'application/json': { schema: { type: 'object', properties: {
              success: { type: 'boolean' },
              data: { type: 'array', items: { $ref: '#/components/schemas/Pengaduan' } },
              meta: { type: 'object', properties: { total: { type: 'integer' }, role: { type: 'string' } } }
            } } } }
          },
          ...responses()
        }
      },
      post: {
        tags: ['Pengaduan'],
        summary: 'Tambah pengaduan baru',
        description:
          'Hanya aktor Mahasiswa. Field id, mahasiswaId, status, dan createdAt tidak diterima (400 bila dikirim); ' +
          'pemilik diambil dari token autentikasi.',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PengaduanCreate' } } } },
        responses: {
          '201': {
            description: 'Pengaduan dibuat',
            headers: { Location: { description: 'URL resource baru', schema: { type: 'string' } } },
            content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/Pengaduan' } } } } }
          },
          ...responses()
        }
      }
    },
    '/api/pengaduan/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
      get: {
        tags: ['Pengaduan'],
        summary: 'Ambil detail satu pengaduan',
        description: 'Mahasiswa hanya boleh membaca miliknya sendiri (403 untuk data milik mahasiswa lain).',
        responses: {
          '200': { description: 'Berhasil', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/Pengaduan' } } } } } },
          ...responses()
        }
      },
      put: {
        tags: ['Pengaduan'],
        summary: 'Ubah judul, kategori, dan deskripsi',
        description: 'Hanya pemilik pengaduan dengan status "diajukan" (403 untuk selain itu).',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PengaduanUpdate' } } } },
        responses: {
          '200': { description: 'Berhasil diubah', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/Pengaduan' } } } } } },
          ...responses()
        }
      },
      delete: {
        tags: ['Pengaduan'],
        summary: 'Hapus pengaduan',
        description: 'Hanya pemilik pengaduan dengan status "diajukan".',
        responses: { '204': { description: 'Berhasil dihapus (tanpa konten)' }, ...responses() }
      }
    },
    '/api/pengaduan/{id}/status': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }],
      patch: {
        tags: ['Pengaduan'],
        summary: 'Perbarui status penanganan',
        description: 'Hanya aktor Administrator.',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/StatusUpdate' } } } },
        responses: {
          '200': { description: 'Status diperbarui', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/Pengaduan' } } } } } },
          ...responses()
        }
      }
    }
  },
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'opaque',
        description: 'Header: Authorization: Bearer <token acak 64 hex>. Token unik per sesi dan memiliki masa berlaku.'
      }
    },
    schemas: {
      Pengaduan: pengaduanSchema,
      PengaduanCreate: pengaduanCreateSchema,
      PengaduanUpdate: pengaduanUpdateSchema,
      StatusUpdate: statusUpdateSchema,
      LoginRequest: loginRequestSchema,
      LoginResponse: loginResponseSchema,
      Error: errorSchema
    }
  }
};

module.exports = spec;
