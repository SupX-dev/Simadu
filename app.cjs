'use strict';

/**
 * Aplikasi Express 5 (tanpa listener HTTP — logika pemisahan app vs server).
 *
 * Urutan middleware = salah satu kontrol keamanan:
 *   security headers -> body parser (limit) -> health/docs -> auth router
 *   -> pengaduan router (requireAuth) -> 404 -> error handler terpusat
 */
const path = require('node:path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');

const config = require('./src/config.cjs');
const spec = require('./src/openapi.cjs');
const securityHeaders = require('./src/middleware/securityHeaders.cjs');
const { notFoundHandler, errorHandler } = require('./src/middleware/errorHandler.cjs');
const authRoutes = require('./src/routes/authRoutes.cjs');
const pengaduanRoutes = require('./src/routes/pengaduanRoutes.cjs');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', false);
app.set('json spaces', 2);

app.use(securityHeaders);
app.use(express.json({ limit: config.jsonBodyLimit }));
app.use((req, res, next) => {
  req.clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
  next();
});

/* --------------------------- observability --------------------------- */
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'SIMADU API',
    version: '1.0.0',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

/* --------------------------- dokumentasi ----------------------------- */
app.get('/openapi.json', (req, res) => {
  res.status(200).json(spec);
});

app.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(spec, {
    customSiteTitle: 'SIMADU API Docs',
    customCss: '.swagger-ui .topbar { display: none }',
    swaggerOptions: { persistAuthorization: false, docExpansion: 'list', filter: true }
  })
);

/* ------------------------------- API --------------------------------- */
app.use('/api/auth', authRoutes);
app.use('/api/pengaduan', pengaduanRoutes);

/* --------------------------- 404 & errors ---------------------------- */
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
