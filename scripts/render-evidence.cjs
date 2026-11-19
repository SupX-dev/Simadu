'use strict';

/**
 * Mengubah docs/hasil-uji.json menjadi halaman HTML statis (docs/hasil-uji.html)
 * yang siap difoto per kartu. Data di-inline saat build (tanpa fetch) agar
 * halaman tetap utuh ketika dibuka lewat file://.
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'hasil-uji.json'), 'utf8'));

const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

function truncate(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\n… (dipotong, total ${text.length} karakter)`;
}

function bodyText(body) {
  if (body === null || body === undefined) return '(tanpa body)';
  return truncate(JSON.stringify(body, null, 2), 600);
}

function headerText(headers) {
  const entries = Object.entries(headers || {});
  if (entries.length === 0) return '(tanpa header tambahan)';
  return entries.map(([k, v]) => `${k}: ${v}`).join('\n');
}

const cards = [...data.cases]
  .sort((a, b) => a.no - b.no)
  .map((c) => `
  <section class="card ${c.pass ? 'pass' : 'fail'}">
    <div class="head">
      <span class="badge">Poin ${String(c.no).padStart(2, '0')}</span>
      <h2>${esc(c.scenario)}</h2>
    </div>
    <div class="chips">
      <span class="chip ${c.pass ? 'ok' : 'bad'}">Aktual: ${esc(c.actual)}</span>
      <span class="chip">Harapan: ${esc(c.expected)}</span>
      <span class="chip status ${c.pass ? 'ok' : 'bad'}">${c.pass ? 'PASS' : 'FAIL'}</span>
    </div>
    <div class="label">Request — ${esc(c.request.method)} ${esc(c.request.path)}</div>
    <pre>${esc(headerText(c.request.headers))}
${esc(bodyText(c.request.body))}</pre>
    <div class="label">Response — HTTP ${esc(c.response.status)}</div>
    <pre>${esc(bodyText(c.response.body))}</pre>
  </section>`)
  .join('\n');

const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Bukti Hasil Pengujian SIMADU API</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 26px 28px 34px; width: 900px;
    background: #0b1020; color: #e6edf7;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
  }
  h1 { font-size: 21px; margin: 0 0 4px; letter-spacing: -0.01em; }
  .sub { font: 12px/1.6 ui-monospace, Consolas, "Courier New", monospace; color: #8fa3bf; margin-bottom: 14px; }
  .summary {
    display: flex; gap: 10px; margin: 0 0 18px; flex-wrap: wrap;
    font: 12px/1.4 ui-monospace, Consolas, monospace;
  }
  .summary span {
    background: #10203a; border: 1px solid #23324f; border-radius: 999px;
    padding: 5px 11px; color: #b9cbe6;
  }
  .summary span.good { color: #34d399; border-color: #14532d; background: #0c1f1a; }
  .card {
    background: #111a2e; border: 1px solid #24314d; border-left: 4px solid #22c55e;
    border-radius: 10px; padding: 14px 18px 16px; margin: 0 0 14px;
  }
  .card.fail { border-left-color: #ef4444; }
  .head { display: flex; align-items: center; gap: 12px; }
  .badge {
    flex: 0 0 auto; background: #1d4ed8; color: #eff6ff; border-radius: 6px;
    font: 600 11px/1 ui-monospace, Consolas, monospace; letter-spacing: 0.04em;
    padding: 6px 9px;
  }
  h2 { font-size: 14.5px; font-weight: 600; margin: 0; color: #f1f5fb; }
  .chips { display: flex; gap: 8px; flex-wrap: wrap; margin: 10px 0 2px; }
  .chip {
    font: 11px/1 ui-monospace, Consolas, monospace; padding: 5px 9px;
    border-radius: 999px; border: 1px solid #2c3a58; color: #b6c8e4; background: #0d1729;
  }
  .chip.ok { color: #34d399; border-color: #14563b; }
  .chip.bad { color: #f87171; border-color: #7f1d1d; }
  .chip.status { font-weight: 700; letter-spacing: 0.06em; }
  .label {
    font: 10px/1 ui-monospace, Consolas, monospace; text-transform: uppercase;
    letter-spacing: 0.1em; color: #7c8db0; margin: 12px 0 0;
  }
  pre {
    margin: 6px 0 0; padding: 10px 12px; background: #0a1222; border: 1px solid #1e2a44;
    border-radius: 7px; color: #cbd5e1;
    font: 11px/1.5 ui-monospace, Consolas, "Courier New", monospace;
    white-space: pre-wrap; word-break: break-word;
  }
  .foot { margin-top: 18px; font: 11px/1.5 ui-monospace, Consolas, monospace; color: #64748b; }
</style>
</head>
<body>
  <h1>Bukti Hasil Pengujian Fungsional &amp; Keamanan — SIMADU API</h1>
  <div class="sub">${esc(data.meta.service)} · ${esc(data.meta.base)} · Node ${esc(data.meta.node)} · dijalankan ${esc(data.meta.tanggal)}</div>
  <div class="summary">
    <span>Total: ${data.summary.total}</span>
    <span class="good">PASS: ${data.summary.passed}</span>
    <span${data.summary.failed > 0 ? ' class="bad"' : ''}>FAIL: ${data.summary.failed}</span>
    <span>Authorization dan password disamarkan</span>
  </div>
  ${cards}
  <div class="foot">Diambil dari eksekusi nyata tests/run-tests.cjs terhadap server lokal. Token &amp; password disamarkan saat capture.</div>
</body>
</html>
`;

fs.writeFileSync(path.join(root, 'docs', 'hasil-uji.html'), html, 'utf8');
console.log(`docs/hasil-uji.html ditulis (${data.cases.length} kartu)`);
