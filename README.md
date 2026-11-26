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
```


