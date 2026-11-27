'use strict';

const express = require('express');
const storage = require('../lib/storage');
const { requireAuth } = require('../lib/permissions');
const { limiters } = require('../lib/rate-limit');
const { ValidationError } = require('../lib/errors');

function createUploadsRouter() {
  const router = express.Router();

  // Accepts base64 JSON payload or raw multipart buffer attached by upload middleware
  router.post('/', requireAuth, limiters.uploads.middleware(), async (req, res, next) => {
    try {
      if (req.file && req.file.buffer) {
        const saved = await storage.saveBuffer(req.file.buffer, {
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          folder: req.body.folder || 'general'
        });
        return res.status(201).json({ ok: true, file: saved });
      }

      if (req.body && req.body.base64 && req.body.mimeType) {
        const buffer = Buffer.from(String(req.body.base64), 'base64');
        const saved = await storage.saveBuffer(buffer, {
          originalName: req.body.filename || 'upload',
          mimeType: req.body.mimeType,
          folder: req.body.folder || 'general'
        });
        return res.status(201).json({ ok: true, file: saved });
      }

      throw new ValidationError('No valid file payload provided');
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createUploadsRouter;
