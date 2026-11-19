'use strict';

/** Menulis docs/openapi.json dari spesifikasi tunggal di src/openapi.cjs. */
const fs = require('node:fs');
const path = require('node:path');
const spec = require('../src/openapi.cjs');

const outDir = path.join(__dirname, '..', 'docs');
fs.mkdirSync(outDir, { recursive: true });

const outFile = path.join(outDir, 'openapi.json');
fs.writeFileSync(outFile, `${JSON.stringify(spec, null, 2)}\n`, 'utf8');

console.log(`openapi.json ditulis: ${outFile} (${fs.statSync(outFile).size} byte)`);
