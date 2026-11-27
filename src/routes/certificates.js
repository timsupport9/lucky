'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { generateCertificateSerial } = require('../lib/tokens');
const { NotFoundError, ValidationError } = require('../lib/errors');

function createCertificatesRouter({ db = null } = {}) {
  const router = express.Router();
  const issuedStore = new Map();

  // Public verification endpoint
  router.get('/public/verify', async (req, res, next) => {
    try {
      const serial = String(req.query.serial || '').trim().toUpperCase();
      if (!serial) {
        throw new ValidationError('Certificate serial query parameter is required');
      }

      if (issuedStore.has(serial)) {
        return res.json({ valid: true, certificate: issuedStore.get(serial) });
      }

      if (db && typeof db.query === 'function') {
        const r = await db.query(
          'SELECT serial, holder_name, course_title, issued_at, status FROM certificates WHERE serial = $1',
          [serial]
        ).catch(() => ({ rows: [] }));
        if (r.rows && r.rows[0]) {
          const row = r.rows[0];
          return res.json({
            valid: row.status !== 'revoked',
            certificate: {
              serial: row.serial,
              holderName: row.holder_name,
              courseTitle: row.course_title,
              issuedAt: row.issued_at,
              status: row.status || 'ACTIVE'
            }
          });
        }
      }

      throw new NotFoundError('Certificate serial not found');
    } catch (err) {
      return next(err);
    }
  });

  router.post('/issue', requireAuth, async (req, res, next) => {
    try {
      const courseId = String(req.body.courseId || '').trim();
      const courseTitle = String(req.body.courseTitle || 'Accredited Course').trim();
      if (!courseId) {
        throw new ValidationError('courseId is required');
      }

      const serial = generateCertificateSerial(courseId, req.user.id);
      const cert = {
        serial,
        userId: req.user.id,
        holderName: req.user.name || req.user.email || 'Verified Learner',
        courseId,
        courseTitle,
        issuedAt: new Date().toISOString().slice(0, 10),
        status: 'ACTIVE'
      };

      issuedStore.set(serial, cert);

      if (db && typeof db.query === 'function') {
        await db.query(
          `INSERT INTO certificates (serial, user_id, holder_name, course_id, course_title, status)
           VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
           ON CONFLICT (serial) DO NOTHING`,
          [cert.serial, cert.userId, cert.holderName, cert.courseId, cert.courseTitle]
        ).catch(() => {});
      }

      return res.status(201).json({ ok: true, certificate: cert });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createCertificatesRouter;
