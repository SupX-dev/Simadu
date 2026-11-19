'use strict';

/** Titik masuk server HTTP — hanya membind app.cjs ke host/port. */
const http = require('node:http');
const config = require('./src/config.cjs');
const app = require('./app.cjs');

const server = http.createServer(app);

server.listen(config.port, config.host, () => {
  const base = `http://${config.host}:${config.port}`;
  console.log('------------------------------------------------------------');
  console.log('SIMADU API berjalan');
  console.log(`  Base URL    : ${base}`);
  console.log(`  Health      : ${base}/health`);
  console.log(`  Swagger UI  : ${base}/docs`);
  console.log(`  OpenAPI     : ${base}/openapi.json`);
  console.log(`  Node        : ${process.version} | env: ${config.env}`);
  console.log('  Akun demo   : mahasiswa1 / mahasiswa2 / admin1 (lihat README)');
  console.log('------------------------------------------------------------');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} sudah dipakai. Ubah PORT di .env lalu jalankan ulang.`);
    process.exit(1);
  }
  throw err;
});

process.on('SIGINT', () => {
  console.log('\nServer dihentikan.');
  server.close(() => process.exit(0));
});
