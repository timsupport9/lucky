'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { releaseManifestBuilder } = require('../lib/release-manifest');

function createReleaseManifestsRouter() {
  const router = express.Router();

  router.post(
    '/',
    requireRole(['admin', 'super_admin']),
    validateMiddleware({
      body: {
        releaseTag: { type: 'string', required: true, maxLength: 64 },
        environment: { type: 'string', default: 'production' },
        wiringVersion: { type: 'string', default: 'v13' },
        latestMigration: { type: 'string', default: '025' },
        packagesIncluded: { type: 'array' }
      }
    }),
    (req, res, next) => {
      try {
        const manifest = releaseManifestBuilder.buildManifest({
          ...req.body,
          createdBy: req.user.id
        });
        res.status(201).json({ ok: true, manifest });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/', requireRole(['admin', 'super_admin']), (_req, res) => {
    res.json({ ok: true, manifests: releaseManifestBuilder.listManifests() });
  });

  return router;
}

module.exports = createReleaseManifestsRouter;
