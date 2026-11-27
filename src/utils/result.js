'use strict';

function ok(value) {
  return Object.freeze({ ok: true, value });
}

function err(error) {
  return Object.freeze({ ok: false, error });
}

function unwrapOr(result, fallback) {
  return result && result.ok ? result.value : fallback;
}

module.exports = { ok, err, unwrapOr };
