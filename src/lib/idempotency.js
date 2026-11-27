'use strict';

const crypto = require('crypto');
const { ConflictError } = require('./errors');

const localRecords = new Map();

function hashBody(payload) {
  return crypto.createHash('sha256').update(JSON.stringify(payload || {})).digest('hex');
}

async function executeIdempotent({ db = null, scope, key, payload, fn, ttlMs = 24 * 3600 * 1000 }) {
  if (!key) {
    return { replayed: false, result: await fn() };
  }

  const compositeKey = `${scope}:${key}`;
  const payloadHash = hashBody(payload);
  const now = Date.now();

  if (db && typeof db.query === 'function') {
    try {
      const existing = await db.query(
        'SELECT payload_hash, response_json, expires_at FROM idempotency_keys WHERE idempotency_key = $1',
        [compositeKey]
      );
      const row = existing.rows && existing.rows[0];
      if (row && new Date(row.expires_at).getTime() > now) {
        if (row.payload_hash !== payloadHash) {
          throw new ConflictError('Idempotency key reused with different request payload');
        }
        return { replayed: true, result: JSON.parse(row.response_json) };
      }
    } catch (err) {
      if (err instanceof ConflictError) throw err;
    }
  }

  const mem = localRecords.get(compositeKey);
  if (mem && mem.expiresAt > now) {
    if (mem.payloadHash !== payloadHash) {
      throw new ConflictError('Idempotency key reused with different request payload');
    }
    return { replayed: true, result: mem.result };
  }

  const result = await fn();
  const expiresAt = now + ttlMs;

  localRecords.set(compositeKey, { payloadHash, result, expiresAt });

  if (db && typeof db.query === 'function') {
    await db.query(
      `INSERT INTO idempotency_keys (idempotency_key, payload_hash, response_json, expires_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (idempotency_key) DO NOTHING`,
      [compositeKey, payloadHash, JSON.stringify(result), new Date(expiresAt).toISOString()]
    ).catch(() => {});
  }

  return { replayed: false, result };
}

module.exports = { executeIdempotent, hashBody };
