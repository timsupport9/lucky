'use strict';

const crypto = require('crypto');

function getSecret() {
  return process.env.JWT_SECRET || process.env.APP_SECRET || 'experthub-dev-fallback-secret-change-me';
}

function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function signStatelessToken(payload, ttlSeconds = 3600) {
  const data = Object.assign({}, payload, {
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  });
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyStatelessToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return { valid: false, reason: 'MALFORMED_TOKEN' };
  }
  const [encoded, providedSig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(providedSig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: 'INVALID_SIGNATURE' };
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
      return { valid: false, reason: 'EXPIRED_TOKEN' };
    }
    return { valid: true, payload };
  } catch (_) {
    return { valid: false, reason: 'CORRUPT_PAYLOAD' };
  }
}

function generateCertificateSerial(courseId, userId) {
  const stamp = Date.now().toString(36).toUpperCase();
  const digest = crypto
    .createHmac('sha256', getSecret())
    .update(`${courseId}:${userId}:${stamp}`)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
  return `EH-${stamp}-${digest}`;
}

module.exports = {
  generateOpaqueToken,
  hashToken,
  signStatelessToken,
  verifyStatelessToken,
  generateCertificateSerial
};
