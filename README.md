# SIMADU API — UTS Web Service Engineering 20261

REST API System Layanan Informasi dan Pengaduan Mahasiswa (SIMADU) dengan arsitektur berlapis (middleware → router → controller → service → repository), autentikasi Bearer token opak, dan dokumentasi OpenAPI 3.1. Semua komentar kode, pesan error, dan dokumentasi dalam Bahasa Indonesia.

## Ringkasan

- **Node.js 24** · Express 5.3.0 · CommonJS (.cjs) · dependensi di-install dengan `--save-exact`
- Server loopback `127.0.0.1:3000` (tidak dibuka ke jaringan lab)
- `app.cjs` (Express app, tanpa listener) + `server.cjs` (HTTP listener) agar pengujian bisa memuat app tanpa bind port
- Autentikasi: token opak acak 32 byte (hex), hanya digest SHA-256 yang disimpan server; TTL default 60 menit
- Password: **tidak pernah plaintext** — salt acak + hash scrypt
- Validasi body JSON 16kb, allow-list field (field tak dikenal → 400), content-type `application/json` wajib (415)
- Header keamanan: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`; `x-powered-by` di-disable
- Login throttle: maksimal 5 percobaan gagal per IP per window 60 detik (429 `RATE_LIMITED`)
- Spesifikasi tunggal `src/openapi.cjs` → `docs/openapi.json`; Swagger UI di `/docs`

## Akun demo (seeded di memori)

| username | NIM | nama | role | password |
|----------|-----|------|------|----------|
| mahasiswa1 | MHS0001 | Rani Putri | mahasiswa | lihat `.env.example` |
| mahasiswa2 | MHS0002 | Budi Santoso | mahasiswa | lihat `.env.example` |
| admin1 | ADM0001 | Siti Administrasi | administrator | lihat `.env.example` |

Password seed tercatat di `.env.example` (file **tidak di-commit**); di memori disimpan sebagai hash scrypt, bukan plaintext.

## Cara menjalankan

```bash
cd simadu-api
npm install --save-exact     # sudah dijalankan; node_modules ada di repository lokal
node server.cjs              # server di 127.0.0.1:3000
```

- `GET http://127.0.0.1:3000/health` — status layanan
- `GET http://127.0.0.1:3000/openapi.json` — spesifikasi OpenAPI 3.1
- `GET http://127.0.0.1:3000/docs/` — Swagger UI interaktif

Generate ulang `docs/openapi.json`:

```bash
node scripts/generate-openapi.cjs
```

Jalankan seluruh tes (17 skenario, mencakup 12 skenario wajib) terhadap server yang berjalan:

```bash
npm run test:api
# atau: node tests/run-tests.cjs
```

Hasil test ditulis ke `docs/hasil-uji.json` (password & token disamarkan).

## Struktur folder

```
simadu-api/
├── app.cjs                 # Express app (tanpa listener)
├── server.cjs              # HTTP listener 127.0.0.1:3000
├── package.json            # express 5.3.0 + swagger-ui-express 5.0.1 (--save-exact)
├── .env.example            # dokumentasi variabel lingkungan (password demo [REDACTED] saat commit)
├── .gitignore              # .env, node_modules, logs, dsb tidak di-commit
├── README.md
├── LAPORAN_UTS_SIMADU.pdf  # laporan lengkap UTS
├── src/
│   ├── config.cjs          # konfigurasi + seed
│   ├── errors.cjs          # HttpError + ERROR_CODES
│   ├── openapi.cjs         # spesifikasi OpenAPI 3.1 tunggal
│   ├── controllers/
│   │   ├── authController.cjs
│   │   └── pengaduanController.cjs
│   ├── middleware/
│   │   ├── auth.cjs            # requireAuth, requireRole
│   │   ├── validation.cjs      # JSON body, allow-list field, parseId
│   │   ├── errorHandler.cjs    # notFound + error handler terpusat
│   │   └── securityHeaders.cjs # header keamanan
│   ├── repositories/
│   │   ├── userRepository.cjs     # 3 user, salt acak + hash scrypt
│   │   └── pengaduanRepository.cj
│   ├── services/
│   │   ├── authService.cjs        # token opak + SHA-256 digest + TTL + throttle
│   │   └── pengaduanService.cjs   # aturan kepemilikan & status
│   └── routes/
│       ├── authRoutes.cjs
│       └── pengaduanRoutes.cjs
├── tests/
│   └── run-tests.cjs         # 17 skenario uji
├── scripts/
│   ├── generate-openapi.cjs  # tulis docs/openapi.json
│   └── render-evidence.cjs   # tulis docs/hasil-uji.html
└── docs/
    ├── openapi.json
    ├── hasil-uji.json / .html
    ├── bukti-01..17.png      # tangkapan layar per skenario uji
    ├── bukti-ringkasan-17-poin.png
    ├── bukti-arsitektur.png
    └── bukti-swagger-ui.png
```

## Jawaban cepat (pertanyaan demonstrasi)

| # | Pertanyaan | Jawaban singkat |
|---|------------|-----------------|
| 1 | Apakah password disimpan plaintext? | **Tidak.** Hash scrypt (N=16384, r=8, p=1, keylen=64) + salt acak 16 byte per user. |
| 2 | Semua endpoint perlu autentikasi? | Tidak: `/health`, `/docs`, `/openapi.json`, dan `POST /api/auth/login` publik; sisanya butuh `Authorization: Bearer <token>`. |
| 3 | Cara klien mengetahui jenis autentikasi? | OpenAPI 3.1 mendefinisikan `bearerAuth` (HTTP Bearer); Swagger UI menampilkan tombol **Authorize**. |
| 4 | Tersedia dokumentasi interaktif? | Ya — Swagger UI di `/docs`, spesifikasi di `/openapi.json`, coba langsung via "Try it out". |
| 5 | Bagaimana mendapatkan token? | `POST /api/auth/login {username, password}` → `{success,data:{token,tokenType,expiresIn,expiresAt,user}}`. |
| 6 | Token berlaku berapa lama? | Opaque acak 64 hex, TTL 60 menit; expired → 401 `TOKEN_EXPIRED`; logout mencabut token. Tidak ada refresh token. |
| 7 | Ada hashing password? | Ya, scrypt. Tidak ada bcrypt/argon2 (menghindari dependency native tambahan). |
| 8 | Ada rate limiting? | Ya: login throttle 5 gagal per IP per 60 detik → 429 `RATE_LIMITED`; counter direset setelah login sukses. |
| 9 | Tersedia HTTPS? | Belum — server hanya loopback `127.0.0.1:3000` (HTTP); produksi dipasang reverse proxy dengan TLS. |
| 10 | Tokennya JWT? | Tidak — token opaque acak untuk kesederhanaan lab; tidak menambahkan dependency jwt. |

## Batasan (limitasi)

- Penyimpanan in-memory: data hilang saat server di-restart; adapter database (PostgreSQL/MySQL) belum diterapkan.
- Belum ada HTTPS/TLS; hanya HTTP di loopback.
- Belum ada rate limiting global per endpoint, MFA, atau audit log.
- Tidak ada refresh token; klien harus login ulang setelah token expired.

## Laporan

Laporan lengkap (tabel desain, diagram arsitektur, matriks keamanan, matriks pengujian dengan bukti, 10 jawaban demonstrasi, dan kendala) tersedia sebagai `LAPORAN_UTS_SIMADU.pdf` dan `LAPORAN_UTS_SIMADU.html` di folder `simadu-api/`.
