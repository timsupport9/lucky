/**
 * ExpertHub Client Telemetry & Observability (07-telemetry.js)
 * Captures unhandled runtime errors, promise rejections, slow API timings,
 * and anonymized UX funnel milestones with batched beacon delivery.
 */
(function (global) {
  'use strict';

  class ClientTelemetry {
    constructor() {
      this.queue = [];
      this.maxBatchSize = 25;
      this.flushIntervalMs = 15000;
      this.slowApiThresholdMs = 2500;
      this.endpoint = '/api/telemetry';
      this.enabled = true;
      this.sessionId = this._createSessionId();
      this.timer = null;
    }

    _createSessionId() {
      return 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
    }

    init(options = {}) {
      Object.assign(this, options);
      if (!this.enabled) return this;

      window.addEventListener('error', (event) => {
        this.captureError({
          type: 'window.error',
          message: event.message || 'Script error',
          filename: event.filename || '',
          lineno: event.lineno || 0,
          colno: event.colno || 0,
          stack: event.error && event.error.stack ? String(event.error.stack).slice(0, 1500) : ''
        });
      });

      window.addEventListener('unhandledrejection', (event) => {
        const reason = event.reason;
        this.captureError({
          type: 'unhandledrejection',
          message: reason && reason.message ? reason.message : String(reason || 'Unhandled promise rejection'),
          stack: reason && reason.stack ? String(reason.stack).slice(0, 1500) : ''
        });
      });

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          this.flush(true);
        }
      });

      this.timer = setInterval(() => this.flush(false), this.flushIntervalMs);
      return this;
    }

    track(eventName, properties = {}) {
      if (!this.enabled || !eventName) return;
      this.queue.push({
        kind: 'event',
        name: eventName,
        properties,
        route: window.location.pathname + window.location.hash,
        sessionId: this.sessionId,
        ts: new Date().toISOString()
      });
      if (this.queue.length >= this.maxBatchSize) {
        this.flush(false);
      }
    }

    trackApiTiming(method, url, durationMs, status) {
      if (!this.enabled) return;
      if (durationMs >= this.slowApiThresholdMs || status >= 500) {
        this.queue.push({
          kind: 'api_perf',
          method,
          url: String(url).split('?')[0],
          durationMs: Math.round(durationMs),
          status,
          sessionId: this.sessionId,
          ts: new Date().toISOString()
        });
      }
    }

    captureError(errInfo) {
      if (!this.enabled) return;
      this.queue.push({
        kind: 'error',
        error: errInfo,
        route: window.location.pathname + window.location.hash,
        userAgent: navigator.userAgent,
        sessionId: this.sessionId,
        ts: new Date().toISOString()
      });
      if (this.queue.length >= 5) {
        this.flush(false);
      }
    }

    flush(useBeacon = false) {
      if (this.queue.length === 0) return;
      const batch = this.queue.splice(0, this.queue.length);
      const body = JSON.stringify({ events: batch });

      try {
        if (useBeacon && navigator.sendBeacon) {
          const blob = new Blob([body], { type: 'application/json' });
          navigator.sendBeacon(this.endpoint, blob);
          return;
        }
        fetch(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          keepalive: true
        }).catch(() => {});
      } catch (_) {}
    }
  }

  global.EHTelemetry = new ClientTelemetry();
})(window);
