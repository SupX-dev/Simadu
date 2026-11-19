#!/usr/bin/env python3
"""Membangun spesifikasi JSON untuk docx_create.py dari data hasil uji.

Menghasilkan laporan Word LAPORAN_UTS_SIMADU.docx yang isinya sepadan
dengan versi PDF, memakai 17 tangkapan layar di docs/.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
SPEC = os.path.join(ROOT, "scripts", "laporan-spec.json")
OUT = os.path.join(ROOT, "LAPORAN_UTS_SIMADU.docx")
HELPER = r"C:\Users\USER\AppData\Local\hermes\skills\productivity\microsoft-office\scripts\docx_create.py"
PY = sys.executable

with open(os.path.join(DOCS, "hasil-uji.json"), encoding="utf-8") as fh:
    hasil = json.load(fh)
kasus = sorted(hasil["cases"], key=lambda c: c["no"])

blocks: list[dict] = []


def h(text: str, level: int = 1) -> None:
    blocks.append({"type": "heading", "text": text, "level": level})


def p(text: str, style: str | None = None) -> None:
    block: dict = {"type": "paragraph", "text": text}
    if style:
        block["style"] = style
    blocks.append(block)


def rich(parts: list[tuple[str, dict]]) -> None:
    blocks.append({
        "type": "paragraph",
        "runs": [{"text": t, **fmt} for t, fmt in parts],
    })


def bullets(items: list[str]) -> None:
    blocks.append({"type": "bullet_list", "items": items})


def numbered(items: list[str]) -> None:
    blocks.append({"type": "numbered_list", "items": items})


def table(header: list[str], rows: list[list[str]], widths: list[int] | None = None) -> None:
    block = {"type": "table", "header": header, "rows": rows, "style": "Table Grid", "header_bold": True}
    blocks.append(block)


def code(text: str) -> None:
    blocks.append({"type": "paragraph", "text": text, "style": "Kode"})


def image(name: str, width_mm: int = 168, caption: str | None = None) -> None:
    blocks.append({"type": "image", "path": os.path.join(DOCS, name), "width_mm": width_mm})
    if caption:
        p(caption, "Keterangan")


def page_break() -> None:
    blocks.append({"type": "page_break"})


# ---------------------------------------------------------------- sampul
p("LAPORAN UJIAN TENGAH SEMESTER", "SampulAtas")
h("SIMADU — System Layanan Informasi dan Pengaduan Mahasiswa", 1)
p("REST API berbasis Node.js, Express 5, dan OpenAPI 3.1 dengan autentikasi Bearer token opaque", "SampulSub")
p("")
table(
    ["Item", "Keterangan"],
    [
        ["Mata kuliah", "Web Service Engineering 20261"],
        ["Bentuk tugas", "Ujian Tengah Semester — membangun REST API dan laporan pengujian"],
        ["Teknologi", "Node.js 24, Express 5.3.0, swagger-ui-express 5.0.1, OpenAPI 3.1"],
        ["Lokasi proyek", r"C:\Users\USER\Desktop\WSE_UTS\simadu-api"],
        ["Tanggal", "19 November 2026"],
    ],
)
p("")
p("Identitas mahasiswa")
table(
    ["Nama", "NIM", "Kelas"],
    [["", "", ""], ["", "", ""]],
)
p("")
p("Catatan: isi kolom identitas di atas sebelum dikumpulkan.")

page_break()

# ---------------------------------------------------------------- 1. ringkasan
h("1. Ringkasan dan ruang lingkup", 1)
p(
    "SIMADU API menyediakan layanan informasi dan pengaduan mahasiswa melalui REST/JSON dengan dua aktor: "
    "Mahasiswa dan Administrator. Aplikasi dibangun berlapis agar aturan otorisasi terpusat di service, "
    "bukan tersebar di route. Seluruh identitas pemilik dan id dibuat server — klien tidak boleh mengirimkannya."
)
table(
    ["Aspek", "Keputusan"],
    [
        ["Runtime & framework", "Node.js 24, Express 5.3.0, CommonJS (.cjs), dependensi --save-exact"],
        ["Pemisahan app/server", "app.cjs tanpa listener + server.cjs sebagai listener agar pengujian tidak mengikat port"],
        ["Basis data", "In-memory (Map/array) untuk lab; adapter database disiapkan sebagai pengembangan"],
        ["Dokumentasi", "src/openapi.cjs sebagai sumber tunggal, menghasilkan docs/openapi.json, Swagger UI di /docs"],
        ["Bukti uji", "17 skenario otomatis (tests/run-tests.cjs) + tangkapan layar per kasus"],
    ],
)

h("1.1 Akun demo", 2)
table(
    ["username", "NIM", "nama", "role"],
    [
        ["mahasiswa1", "MHS0001", "Rani Putri", "mahasiswa"],
        ["mahasiswa2", "MHS0002", "Budi Santoso", "mahasiswa"],
        ["admin1", "ADM0001", "Siti Administrasi", "administrator"],
    ],
)
p(
    "Password akun demo tercatat di berkas .env.example (tidak ditampilkan pada laporan ini). Di memori, "
    "password disimpan sebagai hash scrypt dengan salt acak, bukan plaintext."
)

# ---------------------------------------------------------------- 2. arsitektur
h("2. Desain arsitektur", 1)
image("bukti-arsitektur.png", 168, "Gambar 1. Pola consumer–provider berlapis: klien → middleware → router → controller → service → repository → penyimpanan.")
table(
    ["Lapisan", "Tanggung jawab", "Berkas"],
    [
        ["Middleware", "Header keamanan, parser JSON 16kb, autentikasi Bearer, validasi field, error handler terpusat", "src/middleware/*.cjs"],
        ["Router", "Pemetaan URL + metode ke controller; memisahkan kontrak HTTP dari logika", "src/routes/*.cjs"],
        ["Controller", "Membaca req.validated, memanggil service, menyusun respons JSON + status code", "src/controllers/*.cjs"],
        ["Service", "Aturan bisnis: peran, kepemilikan data, transisi status", "src/services/*.cjs"],
        ["Repository", "Akses data murni (CRUD) ke penyimpanan in-memory", "src/repositories/*.cjs"],
    ],
)

# ---------------------------------------------------------------- 3. desain API
h("3. Desain API dan sumber daya", 1)
h("3.1 Tabel endpoint", 2)
table(
    ["#", "Metode", "Path", "Keterangan", "Auth"],
    [
        ["1", "POST", "/api/auth/login", "Autentikasi pengguna", "Publik"],
        ["2", "GET", "/api/auth/me", "Identitas pemilik token aktif", "Bearer"],
        ["3", "POST", "/api/auth/logout", "Mencabut token di sisi server", "Bearer"],
        ["4", "GET", "/api/pengaduan", "Daftar pengaduan sesuai hak akses", "Bearer"],
        ["5", "POST", "/api/pengaduan", "Tambah pengaduan baru", "Bearer"],
        ["6", "GET", "/api/pengaduan/{id}", "Detail satu pengaduan", "Bearer"],
        ["7", "PUT", "/api/pengaduan/{id}", "Ubah judul, kategori, deskripsi", "Bearer"],
        ["8", "DELETE", "/api/pengaduan/{id}", "Hapus pengaduan", "Bearer"],
        ["9", "PATCH", "/api/pengaduan/{id}/status", "Perbarui status penanganan", "Bearer"],
    ],
)

h("3.2 Model data pengaduan", 2)
code(
    '{\n'
    '  "id": 4,\n'
    '  "judul": "Kondisi toilet gedung F rusak",\n'
    '  "kategori": "Fasilitas",      // Fasilitas | Nilai | Lingkungan | Kesehatan\n'
    '  "deskripsi": "Toilet lantai 1 tidak menyala sejak pagi",\n'
    '  "status": "diajukan",         // diajukan -> diproses -> selesai\n'
    '  "mahasiswaId": "MHS0001",     // diisi server dari token\n'
    '  "createdAt": "2026-11-19T04:15:21.379Z",\n'
    '  "updatedAt": "2026-11-19T04:15:21.379Z"\n'
    '}'
)
p("Hanya pengaduan berstatus diajukan yang boleh diubah (PUT) atau dihapus pemiliknya. Perubahan status hanya oleh administrator.")

h("3.3 Format respons dan error", 2)
code(
    'Sukses : { "success": true,  "data": { ... } }\n'
    'Error  : { "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Judul wajib diisi" }, "traceId": "..." }'
)
p(
    "Kode status yang dipakai: 200 OK, 201 Created, 204 No Content, 400 VALIDATION_ERROR, "
    "401 UNAUTHORIZED/TOKEN_EXPIRED, 403 FORBIDDEN, 404 NOT_FOUND, 415 UNSUPPORTED_MEDIA_TYPE, 429 RATE_LIMITED."
)

# ---------------------------------------------------------------- 4. keamanan
h("4. Keamanan", 1)
h("4.1 Matriks keamanan", 2)
table(
    ["Kontrol", "Penerapan", "Berkas"],
    [
        ["Penyimpanan password", "Salt acak 16 byte + scrypt (N=16384, r=8, p=1, keylen=64), verifikasi timingSafeEqual. Tidak ada plaintext.", "src/repositories/userRepository.cjs"],
        ["Token sesi", "Opaque crypto.randomBytes(32) menjadi 64 hex; server hanya menyimpan digest SHA-256; TTL 60 menit", "src/services/authService.cjs"],
        ["Throttle login", "Maksimal 5 kegagalan per IP per 60 detik -> 429 RATE_LIMITED; counter reset saat login sukses", "src/services/authService.cjs"],
        ["Header keamanan", "X-Content-Type-Options nosniff, X-Frame-Options DENY, Referrer-Policy no-referrer, Cache-Control no-store; x-powered-by dimatikan", "src/middleware/securityHeaders.cjs"],
        ["Validasi input", "Content-Type wajib JSON (415), body maksimal 16kb, allow-list field (field asing -> 400), validasi tipe/panjang/enum", "src/middleware/validation.cjs"],
        ["Otorisasi", "Peran dan kepemilikan data diperiksa di service sebelum repository dipanggil", "src/services/pengaduanService.cjs"],
        ["Batas jaringan", "Listener hanya 127.0.0.1:3000 (loopback), tidak terbuka ke jaringan lab", "server.cjs, src/config.cjs"],
    ],
)

h("4.2 Matriks hak akses per aktor", 2)
table(
    ["Aktor", "Auth & profil", "Pengaduan", "Ditolak"],
    [
        ["Mahasiswa", "Login dan profil sendiri", "Hanya pengaduan miliknya (NIM sendiri); boleh membuat dan mengubah selama status diajukan", "403 saat menyentuh data orang lain, mengubah status, atau menghapus"],
        ["Administrator", "Login dan profil sendiri", "Semua pengaduan: baca, ubah, hapus, ubah status", "Tidak membuat pengaduan atas nama mahasiswa"],
    ],
)

# ---------------------------------------------------------------- 5. pengujian
h("5. Hasil pengujian", 1)
p(
    f"Seluruh tes dijalankan terhadap server yang berjalan (http://127.0.0.1:3000) dengan skrip tests/run-tests.cjs. "
    f"Hasil: {hasil['summary']['passed']} dari {hasil['summary']['total']} skenario PASS "
    f"(12 skenario wajib pada poin 1–12, ditambah 5 skenario keamanan pada poin 13–17). Waktu eksekusi tercatat "
    f"{hasil['meta']['tanggal']}."
)
table(
    ["No", "Skenario", "Harapan", "Aktual", "Status"],
    [[str(c["no"]), c["scenario"], c["expected"], c["actual"], "PASS" if c["pass"] else "FAIL"] for c in kasus],
)

# ---------------------------------------------------------------- 6. bukti
h("6. Bukti layar per skenario", 1)
p(
    "Tangkapan layar diambil otomatis dari docs/hasil-uji.html yang dibangun dari docs/hasil-uji.json. "
    "Header Authorization, password, dan token disamarkan sebelum capture sehingga bukti aman dibagikan."
)
for c in kasus:
    image(
        f"bukti-{c['no']:02d}.png",
        168,
        f"Gambar poin {c['no']:02d}. {c['scenario']} — harapan {c['expected']}, aktual {c['actual']}, status {'PASS' if c['pass'] else 'FAIL'}.",
    )

# ---------------------------------------------------------------- 7. dokumentasi
h("7. Dokumentasi API (OpenAPI 3.1 + Swagger UI)", 1)
image("bukti-swagger-ui.png", 168, "Gambar Swagger UI di /docs: 9 operasi dalam 2 tag (Auth dan Pengaduan) dengan skema bearerAuth.")
p(
    "Spesifikasi tunggal berada di src/openapi.cjs dan dihasilkan ulang ke docs/openapi.json melalui "
    "node scripts/generate-openapi.cjs. Endpoint /openapi.json menyajikan kontrak yang sama untuk konsumen mesin."
)

# ---------------------------------------------------------------- 8. Q&A
h("8. Jawaban 10 pertanyaan demonstrasi", 1)
qa = [
    ("Apakah password disimpan plaintext?",
     "Tidak. Salt acak 16 byte + hash scrypt (N=16384, r=8, p=1, keylen=64); nilai asli tidak pernah ditulis ke penyimpanan maupun log."),
    ("Apakah seluruh endpoint memerlukan autentikasi?",
     "Tidak. /health, /docs, /openapi.json, dan POST /api/auth/login publik. Delapan operasi lain memerlukan header Authorization: Bearer <token>."),
    ("Bagaimana klien mengetahui jenis autentikasi?",
     "Dari OpenAPI: components.securitySchemes.bearerAuth bertipe http dengan skema bearer, dipasang global pada security; Swagger UI menampilkan tombol Authorize."),
    ("Apakah tersedia dokumentasi interaktif?",
     "Ya. Swagger UI di /docs dan spesifikasi di /openapi.json (OpenAPI 3.1). Setiap operasi dapat dicoba lewat Try it out."),
    ("Bagaimana klien memperoleh token?",
     "POST /api/auth/login dengan {username, password} menghasilkan 200 berisi {token, tokenType, expiresIn, expiresAt, user}. Token dikirim pada header Authorization."),
    ("Apakah token berlaku terbatas?",
     "Ya. Token opaque 64 hex dengan TTL 60 menit (TOKEN_TTL_MINUTES). Setelah kedaluwarsa muncul 401 TOKEN_EXPIRED; logout mencabut token. Tidak ada refresh token."),
    ("Apakah password memakai hashing?",
     "Ya, memakai scrypt dari modul node:crypto. bcrypt atau argon2 tidak dipakai agar tidak menambah dependency native."),
    ("Apakah tersedia rate limiting?",
     "Ya pada login: maksimal 5 kegagalan per IP per 60 detik menghasilkan 429 RATE_LIMITED; counter direset setelah login berhasil. Belum ada rate limit global per endpoint."),
    ("Apakah tersedia HTTPS?",
     "Belum. Layanan berjalan HTTP di loopback 127.0.0.1:3000. Untuk produksi, TLS dipasang di reverse proxy (nginx atau Caddy) di depan aplikasi."),
    ("Apakah token berupa JWT?",
     "Bukan. Token opaque acak tanpa payload dan server menyimpan digest-nya. Dipilih untuk kesederhanaan lab sekaligus memudahkan pencabutan."),
]
for i, (q, a) in enumerate(qa, 1):
    blocks.append({
        "type": "paragraph",
        "runs": [
            {"text": f"{i}. ", "bold": True},
            {"text": q, "bold": True},
        ],
    })
    p(a, "Jawaban")

# ---------------------------------------------------------------- 9. kendala
h("9. Kendala dan batasan", 1)
bullets([
    "Penyimpanan in-memory — data hilang saat server di-restart; adapter PostgreSQL/MySQL belum diterapkan.",
    "Belum HTTPS/TLS — hanya HTTP loopback; enkripsi transport belum diuji pada tugas ini.",
    "Rate limit hanya pada login — belum ada kuota global per endpoint atau per pengguna.",
    "Tanpa MFA dan audit log — autentikasi satu faktor dan tidak ada jejak operasi administrator.",
    "Tanpa refresh token — pengguna harus login ulang setiap 60 menit.",
    "Belum ada pagination/filter lanjutan pada daftar pengaduan, hanya pemisahan berdasarkan peran.",
])

# ---------------------------------------------------------------- 10. cara jalan
h("10. Cara menjalankan dan memverifikasi", 1)
code(
    "cd simadu-api\n"
    "npm install --save-exact        # express 5.3.0 + swagger-ui-express 5.0.1\n"
    "node server.cjs                 # http://127.0.0.1:3000\n\n"
    "node scripts/generate-openapi.cjs   # tulis docs/openapi.json\n"
    "node tests/run-tests.cjs            # 17 skenario -> 17/17 PASS\n"
    "node scripts/render-evidence.cjs    # docs/hasil-uji.html"
)
p(
    "Berkas bukti: docs/bukti-01.png sampai docs/bukti-17.png, docs/bukti-ringkasan-17-poin.png, "
    "docs/bukti-arsitektur.png, dan docs/bukti-swagger-ui.png."
)

spec = {
    "page": {
        "width_mm": 210,
        "height_mm": 297,
        "margins_mm": {"top": 22, "bottom": 20, "left": 20, "right": 18},
    },
    "header": "SIMADU API — Laporan UTS Web Service Engineering 20261",
    "footer": "19 November 2026",
    "footer_page_numbers": True,
    "styles": [
        {"name": "SampulAtas", "base": "Normal", "font": "Calibri", "size_pt": 11, "bold": True, "color": "1F4E79"},
        {"name": "SampulSub", "base": "Normal", "font": "Calibri", "size_pt": 11.5, "italic": True, "color": "44546A"},
        {"name": "Kode", "base": "Normal", "font": "Consolas", "size_pt": 8.5, "color": "1F2937"},
        {"name": "Keterangan", "base": "Normal", "font": "Calibri", "size_pt": 9, "italic": True, "color": "595959"},
        {"name": "Jawaban", "base": "Normal", "font": "Calibri", "size_pt": 10.5, "color": "404040"},
    ],
    "blocks": blocks,
}

with open(SPEC, "w", encoding="utf-8") as fh:
    json.dump(spec, fh, ensure_ascii=False, indent=2)

print("spec:", SPEC, "blok:", len(blocks))
result = subprocess.run([PY, HELPER, SPEC, OUT], capture_output=True, text=True)
print(result.stdout.strip())
if result.returncode != 0:
    print(result.stderr.strip(), file=sys.stderr)
    sys.exit(result.returncode)
print("docx:", OUT, os.path.getsize(OUT), "byte")
