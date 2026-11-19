'use strict';

/**
 * Membangun LAPORAN_UTS_SIMADU.html dari data hasil uji + berkas bukti.
 * PDF dihasilkan terpisah lewat browser (CDP Page.printToPDF).
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const docs = path.join(root, 'docs');
const hasil = JSON.parse(fs.readFileSync(path.join(docs, 'hasil-uji.json'), 'utf8'));
const kasus = [...hasil.cases].sort((a, b) => a.no - b.no);

const ENDPOINTS = [
  ['POST', '/api/auth/login', 'Autentikasi pengguna', 'Publik'],
  ['GET', '/api/auth/me', 'Identitas pemilik token aktif', 'Bearer'],
  ['POST', '/api/auth/logout', 'Mencabut token di sisi server', 'Bearer'],
  ['GET', '/api/pengaduan', 'Daftar pengaduan sesuai hak akses', 'Bearer'],
  ['POST', '/api/pengaduan', 'Tambah pengaduan baru', 'Bearer'],
  ['GET', '/api/pengaduan/{id}', 'Detail satu pengaduan', 'Bearer'],
  ['PUT', '/api/pengaduan/{id}', 'Ubah judul, kategori, deskripsi', 'Bearer'],
  ['DELETE', '/api/pengaduan/{id}', 'Hapus pengaduan', 'Bearer'],
  ['PATCH', '/api/pengaduan/{id}/status', 'Perbarui status penanganan', 'Bearer']
];

const LAPISAN = [
  ['Middleware', 'Header keamanan, parser JSON 16kb, autentikasi Bearer, validasi field, error handler terpusat', 'src/middleware/*.cjs'],
  ['Router', 'Pemetaan URL + metode ke controller; memisahkan kontrak HTTP dari logika', 'src/routes/*.cjs'],
  ['Controller', 'Membaca req.validated, memanggil service, menyusun respons JSON + status code', 'src/controllers/*.cjs'],
  ['Service', 'Aturan bisnis: peran, kepemilikan data, transisi status', 'src/services/*.cjs'],
  ['Repository', 'Akses data murni (CRUD) ke penyimpanan in-memory', 'src/repositories/*.cjs']
];

const PERAN = [
  ['Mahasiswa', 'Login & profil sendiri', 'Hanya pengaduan miliknya (NIM sendiri), dapat membuat dan mengubah selama status diajukan', '403 saat menyentuh data orang lain, ubah status, atau hapus'],
  ['Administrator', 'Login & profil sendiri', 'Semua pengaduan: baca, ubah, hapus, ubah status', 'Tidak membuat pengaduan atas nama mahasiswa']
];

const rows = (cells, tag = '') =>
  `<tr${tag ? ` class="${tag}"` : ''}>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;

const hasilRows = kasus
  .map((c) => rows([c.no, c.scenario, c.expected, c.actual, c.pass ? 'PASS' : 'FAIL'], c.pass ? 'ok' : 'bad'))
  .join('\n  ');

const buktiBlok = kasus
  .map((c) => `
<figure class="shot">
  <img src="docs/bukti-${String(c.no).padStart(2, '0')}.png" alt="Bukti poin ${c.no}">
  <figcaption>Poin ${String(c.no).padStart(2, '0')} — ${c.scenario} · harapan ${c.expected} · aktual ${c.actual} · ${c.pass ? 'PASS' : 'FAIL'}</figcaption>
</figure>`)
  .join('\n');

const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Laporan UTS SIMADU API — Web Service Engineering 20261</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #0b1020; }
  body { width: 940px; padding: 26px 30px 34px; color: #e6edf7;
         font-family: "Segoe UI", system-ui, -apple-system, sans-serif; }
  h1 { font-size: 24px; margin: 0 0 4px; letter-spacing: -0.01em; }
  h2 { font-size: 16px; margin: 22px 0 8px; padding-bottom: 6px; border-bottom: 1px solid #24314d; }
  h3 { font-size: 13px; margin: 14px 0 6px; color: #bfdbfe; }
  p, li { font-size: 12px; line-height: 1.6; color: #c7d6ea; }
  ul { margin: 6px 0 0 18px; padding: 0; }
  .sub { font: 12px/1.5 ui-monospace, Consolas, monospace; color: #8fa3bf; margin-bottom: 4px; }
  .meta { font: 10.5px/1.5 ui-monospace, Consolas, monospace; color: #64748b; margin-bottom: 14px; }
  .cover {
    background: linear-gradient(135deg, #0d1b33, #112544 55%, #0d1b33);
    border: 1px solid #2f4266; border-radius: 12px; padding: 20px 22px; margin-bottom: 18px;
  }
  .cover .kicker { font: 600 10.5px/1 ui-monospace, Consolas, monospace; letter-spacing: 0.16em;
                   text-transform: uppercase; color: #7dd3fc; margin-bottom: 8px; }
  .cover h1 { font-size: 26px; }
  .identitas { margin-top: 12px; font: 11.5px/2 ui-monospace, Consolas, monospace; color: #93a5c2; }
  .identitas span { display: inline-block; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 4px; }
  th, td { border: 1px solid #263453; padding: 5px 8px; font-size: 11px; text-align: left; vertical-align: top; }
  th { background: #10203a; color: #dbe6f5; font-weight: 600; }
  td { background: #101a2d; color: #c3d3e8; }
  tr.ok td { color: #bbf7d0; }
  tr.bad td { color: #fecaca; }
  pre {
    background: #0a1222; border: 1px solid #1e2a44; border-radius: 7px; padding: 10px 12px;
    font: 10.5px/1.55 ui-monospace, Consolas, "Courier New", monospace; color: #cbd5e1;
    white-space: pre-wrap; word-break: break-word; margin: 6px 0 0;
  }
  code { font: 10.5px/1.4 ui-monospace, Consolas, monospace; color: #93c5fd; }
  .note { font: 10.5px/1.5 ui-monospace, Consolas, monospace; color: #8296b3; margin-top: 6px; }
  figure.shot { margin: 12px 0 16px; break-inside: avoid; }
  figure.shot img { width: 100%; height: auto; border: 1px solid #24314d; border-radius: 7px; }
  figcaption { font: 10px/1.5 ui-monospace, Consolas, monospace; color: #8fa3bf; margin-top: 4px; }
  .badge-ok { display: inline-block; background: #14532d; color: #bbf7d0; border-radius: 999px;
              padding: 2px 9px; font: 600 10px/1.5 ui-monospace, Consolas, monospace; }
  .footer { margin-top: 22px; padding-top: 10px; border-top: 1px solid #1e2a44;
            font: 10px/1.6 ui-monospace, Consolas, monospace; color: #64748b; }
</style>
</head>
<body>

<div class="cover">
  <div class="kicker">Laporan Ujian Tengah Semester</div>
  <h1>SIMADU — System Layanan Informasi dan Pengaduan Mahasiswa</h1>
  <div class="sub">REST API · Node.js 24 · Express 5.3.0 · OpenAPI 3.1 · Bearer token opaque</div>
  <div class="meta">Mata kuliah Web Service Engineering 20261 · 19 November 2026</div>
  <div class="identitas">
    Nama&nbsp;&nbsp;: ______________________________<br>
    NIM&nbsp;&nbsp;&nbsp;: ______________________________<br>
    Kelas&nbsp;: ______________________________
  </div>
</div>

<h2>1. Ringkasan dan ruang lingkup</h2>
<p>SIMADU API menyediakan layanan informasi dan pengaduan mahasiswa melalui REST/JSON dengan dua aktor: <strong>Mahasiswa</strong> dan <strong>Administrator</strong>. Aplikasi dibangun berlapis agar aturan otorisasi terpusat di service, bukan tersebar di route. Seluruh identitas pemilik dan id dibuat server — klien tidak boleh mengirimkannya.</p>
<table>
  <tr><th style="width:22%">Aspek</th><th>Keputusan</th></tr>
  ${rows(['Runtime &amp; framework', 'Node.js 24, Express 5.3.0, CommonJS (<code>.cjs</code>), dependensi <code>--save-exact</code>'])}
  ${rows(['Pemisahan app/server', '<code>app.cjs</code> tanpa listener + <code>server.cjs</code> sebagai listener agar pengujian tidak mengikat port'])}
  ${rows(['Basis data', 'In-memory (Map/array) untuk lab; adapter database disiapkan sebagai pengembangan'])}
  ${rows(['Dokumentasi', '<code>src/openapi.cjs</code> sebagai sumber tunggal → <code>docs/openapi.json</code>, Swagger UI di <code>/docs</code>'])}
  ${rows(['Bukti uji', '17 skenario otomatis (<code>tests/run-tests.cjs</code>) + tangkapan layar per kasus'])}
</table>

<h2>2. Desain arsitektur</h2>
<figure class="shot">
  <img src="docs/bukti-arsitektur.png" alt="Diagram arsitektur SIMADU API">
  <figcaption>Pola consumer–provider berlapis: tiga klien (web, mobile, Postman/Swagger) → Express → middleware → router → controller → service → repository → penyimpanan.</figcaption>
</figure>
<table>
  <tr><th style="width:16%">Lapisan</th><th>Tanggung jawab</th><th style="width:24%">Berkas</th></tr>
  ${LAPISAN.map((l) => rows(l)).join('\n  ')}
</table>

<h2>3. Desain API dan sumber daya</h2>
<h3>Tabel endpoint</h3>
<table>
  <tr><th style="width:8%">#</th><th style="width:9%">Metode</th><th style="width:34%">Path</th><th>Keterangan</th><th style="width:12%">Auth</th></tr>
  ${ENDPOINTS.map((e, i) => rows([i + 1, `<strong>${e[0]}</strong>`, `<code>${e[1]}</code>`, e[2], e[3]])).join('\n  ')}
</table>

<h3>Model data pengaduan</h3>
<pre>{
  "id": 4,
  "judul": "Kondisi toilet gedung F rusak",
  "kategori": "Fasilitas",            // Fasilitas | Nilai | Lingkungan | Kesehatan
  "deskripsi": "Toilet lantai 1 ...",
  "status": "diajukan",               // diajukan -> diproses -> selesai
  "mahasiswaId": "MHS0001",           // diisi server dari token
  "createdAt": "2026-11-19T04:15:21.379Z",
  "updatedAt": "2026-11-19T04:15:21.379Z"
}</pre>
<p class="note">Hanya pengaduan berstatus <code>diajukan</code> yang boleh diubah (PUT) atau dihapus pemiliknya. Perubahan status hanya oleh administrator.</p>

<h3>Format respons dan error</h3>
<pre>Sukses : { "success": true,  "data": { ... } }
Error  : { "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Judul wajib diisi", "details": [...] }, "traceId": "..." }</pre>
<p class="note">Kode status dipakai: 200 OK, 201 Created, 204 No Content, 400 VALIDATION_ERROR, 401 UNAUTHORIZED/TOKEN_EXPIRED, 403 FORBIDDEN, 404 NOT_FOUND, 415 UNSUPPORTED_MEDIA_TYPE, 429 RATE_LIMITED.</p>

<h2>4. Keamanan</h2>
<h3>Matriks keamanan</h3>
<table>
  <tr><th style="width:20%">Kontrol</th><th>Penerapan</th><th style="width:20%">Bukti / berkas</th></tr>
  ${rows(['Penyimpanan password', 'Salt acak 16 byte + scrypt (N=16384, r=8, p=1, keylen=64); verifikasi <code>timingSafeEqual</code>. Tidak ada plaintext.', '<code>src/repositories/userRepository.cjs</code>'])}
  ${rows(['Token sesi', 'Opaque <code>crypto.randomBytes(32)</code> → 64 hex; server hanya menyimpan digest SHA-256, TTL 60 menit', '<code>src/services/authService.cjs</code>'])}
  ${rows(['Throttle login', 'Maks. 5 kegagalan per IP per 60 detik → 429 <code>RATE_LIMITED</code>, counter reset saat sukses', '<code>src/services/authService.cjs</code>'])}
  ${rows(['Header keamanan', '<code>X-Content-Type-Options: nosniff</code>, <code>X-Frame-Options: DENY</code>, <code>Referrer-Policy: no-referrer</code>, <code>Cache-Control: no-store</code>; <code>x-powered-by</code> dimatikan', '<code>src/middleware/securityHeaders.cjs</code>'])}
  ${rows(['Validasi input', 'Content-Type wajib JSON (415), body ≤ 16kb, allow-list field (field asing → 400), validasi tipe/panjang/enum', '<code>src/middleware/validation.cjs</code>'])}
  ${rows(['Otorisasi', 'Peran + kepemilikan data diperiksa di service sebelum repository dipanggil', '<code>src/middleware/auth.cjs</code>, <code>src/services/pengaduanService.cjs</code>'])}
  ${rows(['Batas jaringan', 'Listener hanya 127.0.0.1:3000 (loopback), tidak terbuka ke jaringan lab', '<code>server.cjs</code>, <code>src/config.cjs</code>'])}
</table>

<h3>Matriks hak akses per aktor</h3>
<table>
  <tr><th style="width:14%">Aktor</th><th style="width:22%">Auth &amp; profil</th><th>Pengaduan</th><th style="width:26%">Ditolak</th></tr>
  ${PERAN.map((p) => rows(p)).join('\n  ')}
</table>

<h2>5. Hasil pengujian</h2>
<p>Seluruh tes dijalankan terhadap server yang berjalan (<code>http://127.0.0.1:3000</code>) dengan skrip <code>tests/run-tests.cjs</code>. Ringkasan: <span class="badge-ok">${hasil.summary.passed} / ${hasil.summary.total} PASS</span> — 12 skenario wajib (poin 1–12) dan 5 skenario keamanan tambahan (poin 13–17).</p>
<table>
  <tr><th style="width:6%">No</th><th>Skenario</th><th style="width:20%">Harapan</th><th style="width:10%">Aktual</th><th style="width:9%">Status</th></tr>
  ${hasilRows}
</table>

<h2>6. Bukti layar per skenario</h2>
<p class="note">Diambil otomatis dari <code>docs/hasil-uji.html</code>; header Authorization, password, dan token disamarkan sebelum capture.</p>
${buktiBlok}

<h2>7. Dokumentasi API (OpenAPI 3.1 + Swagger UI)</h2>
<figure class="shot">
  <img src="docs/bukti-swagger-ui.png" alt="Swagger UI SIMADU API">
  <figcaption>Swagger UI di <code>/docs</code> menampilkan 9 operasi dalam 2 tag (Auth dan Pengaduan); tombol Authorize memakai skema <code>bearerAuth</code>.</figcaption>
</figure>
<p>Spesifikasi tunggal berada di <code>src/openapi.cjs</code> dan dihasilkan ulang ke <code>docs/openapi.json</code> dengan <code>node scripts/generate-openapi.cjs</code>. Endpoint <code>/openapi.json</code> menyajikan kontrak yang sama untuk konsumen mesin.</p>

<h2>8. Jawaban 10 pertanyaan demonstrasi</h2>
<table>
  <tr><th style="width:4%">#</th><th style="width:32%">Pertanyaan</th><th>Jawaban</th></tr>
  ${rows(['1', 'Apakah password disimpan plaintext?', 'Tidak. Salt acak 16 byte + hash scrypt (N=16384, r=8, p=1, keylen=64); nilai asli tidak pernah ditulis ke penyimpanan maupun log.'])}
  ${rows(['2', 'Apakah seluruh endpoint memerlukan autentikasi?', 'Tidak. <code>/health</code>, <code>/docs</code>, <code>/openapi.json</code>, dan <code>POST /api/auth/login</code> publik. Delapan operasi lain memerlukan <code>Authorization: Bearer &lt;token&gt;</code>.'])}
  ${rows(['3', 'Bagaimana klien mengetahui jenis autentikasi?', 'Dari OpenAPI: <code>components.securitySchemes.bearerAuth</code> bertipe <code>http</code> skema <code>bearer</code>, dipasang global pada <code>security</code>; Swagger UI menampilkan tombol Authorize.'])}
  ${rows(['4', 'Apakah tersedia dokumentasi interaktif?', 'Ya. Swagger UI di <code>/docs</code>, spesifikasi di <code>/openapi.json</code> (OpenAPI 3.1). Setiap operasi dapat dicoba dengan Try it out.'])}
  ${rows(['5', 'Bagaimana klien memperoleh token?', '<code>POST /api/auth/login</code> dengan <code>{username, password}</code> → <code>200</code> berisi <code>{token, tokenType, expiresIn, expiresAt, user}</code>. Token dikirim pada header Authorization.'])}
  ${rows(['6', 'Apakah token berlaku terbatas?', 'Ya. Token opaque 64 hex dengan TTL 60 menit (<code>TOKEN_TTL_MINUTES</code>). Setelah kedaluwarsa → 401 <code>TOKEN_EXPIRED</code>; logout mencabut token. Tidak ada refresh token.'])}
  ${rows(['7', 'Apakah password memakai hashing?', 'Ya, scrypt dari modul <code>node:crypto</code>. bcrypt/argon2 tidak dipakai agar tidak menambah dependency native.'])}
  ${rows(['8', 'Apakah tersedia rate limiting?', 'Ya, pada login: maksimal 5 kegagalan per IP per 60 detik → 429 <code>RATE_LIMITED</code>; counter direset setelah login berhasil. Belum ada rate limit global per endpoint.'])}
  ${rows(['9', 'Apakah tersedia HTTPS?', 'Belum. Layanan berjalan HTTP di loopback 127.0.0.1:3000. Untuk produksi, TLS dipasang di reverse proxy (nginx/Caddy) di depan aplikasi.'])}
  ${rows(['10', 'Apakah token berupa JWT?', 'Bukan. Token opaque acak tanpa payload; server menyimpan digest-nya. Dipilih untuk kesederhanaan lab dan memudahkan pencabutan.'])}
</table>

<h2>9. Kendala dan batasan</h2>
<ul>
  <li><strong>Penyimpanan in-memory</strong> — data hilang saat server di-restart; adapter PostgreSQL/MySQL belum diterapkan.</li>
  <li><strong>Belum HTTPS/TLS</strong> — hanya HTTP loopback; enkripsi transport belum diuji pada tugas ini.</li>
  <li><strong>Rate limit hanya pada login</strong> — belum ada kuota global per endpoint atau per pengguna.</li>
  <li><strong>Tanpa MFA dan audit log</strong> — autentikasi satu faktor, tidak ada jejak operasi administrator.</li>
  <li><strong>Tanpa refresh token</strong> — pengguna harus login ulang setiap 60 menit.</li>
  <li><strong>Belum ada pagination/filter lanjutan</strong> pada daftar pengaduan (hanya pemisahan berdasarkan peran).</li>
</ul>

<h2>10. Cara menjalankan dan memverifikasi</h2>
<pre>cd simadu-api
npm install --save-exact            # express 5.3.0 + swagger-ui-express 5.0.1 (sudah terpasang)
node server.cjs                     # http://127.0.0.1:3000

node scripts/generate-openapi.cjs   # tulis docs/openapi.json
node tests/run-tests.cjs            # 17 skenario -> 17/17 PASS, docs/hasil-uji.json
node scripts/render-evidence.cjs    # docs/hasil-uji.html (sumber tangkapan layar)</pre>
<p class="note">Berkas bukti: <code>docs/bukti-01.png</code> sampai <code>docs/bukti-17.png</code>, <code>docs/bukti-ringkasan-17-poin.png</code>, <code>docs/bukti-arsitektur.png</code>, <code>docs/bukti-swagger-ui.png</code>.</p>

<div class="footer">
  Laporan dibuat dari eksekusi nyata server lokal SIMADU API pada 19 November 2026. Hasil pengujian: ${hasil.summary.passed}/${hasil.summary.total} PASS.
  Data hasil uji tersimpan di <code>docs/hasil-uji.json</code>; seluruh password dan token disamarkan pada bukti.
</div>
</body>
</html>`;

fs.writeFileSync(path.join(root, 'LAPORAN_UTS_SIMADU.html'), html, 'utf8');
console.log('LAPORAN_UTS_SIMADU.html ditulis:', html.length, 'karakter');
