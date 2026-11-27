/* ============================================================
   Express app wiring: CORS, parsers, uploads, static assets,
   SPA fallback and error handler.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const { nanoid } = require('nanoid');

const config = require('../config');
const paths = require('../paths');
const ctx = require('../context');

const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'application/pdf', 'text/plain', 'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip', 'application/vnd.ms-excel',
]);

function buildApp(app) {
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(compression());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan(config.isProd ? 'combined' : 'dev'));

  fs.mkdirSync(config.uploads.dir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, config.uploads.dir),
    filename: (_req, file, cb) =>
      cb(null, `${Date.now()}-${nanoid(8)}${path.extname(file.originalname)}`),
  });

  const upload = multer({
    storage,
    limits: { fileSize: config.uploads.maxFileSize },
    fileFilter: (_req, file, cb) =>
      ALLOWED_MIME.has(file.mimetype)
        ? cb(null, true)
        : cb(new Error('File type not allowed')),
  });

  const memoryUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.uploads.maxFileSize },
  });

  app.locals.upload = upload;
  app.locals.memoryUpload = memoryUpload;

  app.use('/uploads', express.static(config.uploads.dir, {
    fallthrough: true,
    maxAge: config.isProd ? '1h' : 0,
    etag: true,
  }));

  const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 600 });
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { error: 'Too many login attempts' },
  });

  app.use('/api/', apiLimiter);
  app.use('/api/auth/login', loginLimiter);
  app.use('/api/auth/forgot', loginLimiter);
}

function staticAndSpa(app) {
  const publicDir = path.resolve(paths.PUBLIC_DIR);
  const indexFile = path.resolve(paths.INDEX_HTML);

  if (!fs.existsSync(publicDir) || !fs.statSync(publicDir).isDirectory()) {
    throw new Error(`Public directory is missing or invalid: ${publicDir}`);
  }
  if (!fs.existsSync(indexFile) || !fs.statSync(indexFile).isFile()) {
    throw new Error(`Frontend entry point is missing: ${indexFile}`);
  }

  // Serve real files from public/. Do not let missing JS/CSS files fall through
  // to index.html, which makes the browser parse HTML as JavaScript.
  app.use(express.static(publicDir, {
    index: 'index.html',
    fallthrough: true,
    etag: true,
    maxAge: config.isProd ? '1h' : 0,
    setHeaders(res, filePath) {
      if (path.basename(filePath).toLowerCase() === 'index.html') {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  }));

  // Explicit root route guarantees that / opens the actual landing page.
  app.get('/', (_req, res) => res.sendFile(indexFile));

  // Never return index.html for a missing asset. This is a common cause of
  // "Unexpected token '<'" and MIME-type errors in browser consoles.
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/api/')) return next();

    const looksLikeAsset =
      /\.[a-z0-9]{1,12}$/i.test(req.path) ||
      /^\/(js|dashboards|css|assets|fonts|images|uploads)\//i.test(req.path);

    if (looksLikeAsset) {
      return res.status(404).type('text/plain').send(`Asset not found: ${req.path}`);
    }
    return next();
  });

  // Client-side routes such as /about or /dashboard still receive the SPA.
  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    res.sendFile(indexFile);
  });
}

function errorHandler(app) {
  app.use((err, req, res, _next) => {
    console.error('[error]', {
      method: req.method,
      path: req.originalUrl,
      message: err && err.message,
      stack: config.isProd ? undefined : err && err.stack,
    });
    if (res.headersSent) return;
    const status = Number(err.status || err.statusCode || 500);
    res.status(status >= 400 && status <= 599 ? status : 500).json({
      error: config.isProd && status >= 500 ? 'Server error' : (err.message || 'Server error'),
    });
  });
}

module.exports = { buildApp, staticAndSpa, errorHandler, ALLOWED_MIME };
