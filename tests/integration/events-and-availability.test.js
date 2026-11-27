'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createEventsRsvpRouter = require('../../src/routes/events-rsvp');
const createAvailabilityRouter = require('../../src/routes/availability');
const { errorHandler } = require('../../src/lib/errors');

function attachUser(req, _res, next) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    const check = verifyStatelessToken(auth.slice(7));
    if (check.valid) {
      req.user = { id: check.payload.sub, role: check.payload.role || 'user' };
    }
  }
  next();
}

function requestJson(port, method, path, { token = null, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: Object.assign(
          {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
          }
        )
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw || '{}') }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  const app = express();
  app.use(express.json());
  app.use(attachUser);
  app.use('/api/events-rsvp', createEventsRsvpRouter());
  app.use('/api/availability', createAvailabilityRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const hostToken = signStatelessToken({ sub: 'exp-1', role: 'expert' }, 300);
    const learnerToken = signStatelessToken({ sub: 'lrn-1', role: 'user' }, 300);

    // Create event & RSVP
    const evRes = await requestJson(port, 'POST', '/api/events-rsvp', {
      token: hostToken,
      body: { title: 'Career Clinic', startsAt: '2026-12-01T10:00:00.000Z', capacity: 25 }
    });
    assert.strictEqual(evRes.status, 201);

    const rsvpRes = await requestJson(port, 'POST', `/api/events-rsvp/${evRes.body.event.id}/rsvp`, {
      token: learnerToken,
      body: { status: 'going' }
    });
    assert.strictEqual(rsvpRes.status, 200);
    assert.ok(String(rsvpRes.body.rsvp.ticketCode).startsWith('EH-TKT-'));

    // Create & book availability slot
    const slotRes = await requestJson(port, 'POST', '/api/availability/slots', {
      token: hostToken,
      body: {
        expertId: 'exp-1',
        startAt: '2026-12-02T09:00:00.000Z',
        endAt: '2026-12-02T10:00:00.000Z'
      }
    });
    assert.strictEqual(slotRes.status, 201);

    const bookRes = await requestJson(port, 'POST', `/api/availability/slots/${slotRes.body.slot.id}/book`, {
      token: learnerToken,
      body: { expertId: 'exp-1' }
    });
    assert.strictEqual(bookRes.status, 200);
    assert.strictEqual(bookRes.body.slot.status, 'booked');

    console.log('PASS: events-and-availability.test.js');
  } finally {
    server.close();
  }
}

runTests();
