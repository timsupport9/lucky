'use strict';

const crypto = require('crypto');
const { metricsRegistry } = require('../lib/metrics');

function requestContextMiddleware(req, res, next) {
  const incomingId = req.headers['x-request-id'] || req.headers['x-correlation-id'];
  const requestId = incomingId && String(incomingId).trim()
    ? String(incomingId).trim()
    : `req_${crypto.randomBytes(8).toString('hex')}`;

  const startNs = process.hrtime.bigint();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const statusGroup = `${Math.floor((res.statusCode || 200) / 100)}xx`;
    metricsRegistry.increment('http_requests_total', 1, {
      method: req.method,
      status: statusGroup
    });
    metricsRegistry.observeTiming('http_request_duration_ms', elapsedMs);
  });

  next();
}

module.exports = { requestContextMiddleware };
