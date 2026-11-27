/**
 * ExpertHub Session Countdown / Elapsed Timer (components/session-timer.js)
 */
(function (global) {
  'use strict';

  class SessionTimer {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.mode = options.mode === 'elapsed' ? 'elapsed' : 'countdown';
      this.durationSec = Math.max(0, Number(options.durationSec || 0));
      this.remainingSec = this.mode === 'countdown' ? this.durationSec : 0;
      this.warnBeforeSec = options.warnBeforeSec || 300; // 5 minutes
      this.warned = false;
      this.intervalId = null;
      this.onTick = typeof options.onTick === 'function' ? options.onTick : () => {};
      this.onWarning = typeof options.onWarning === 'function' ? options.onWarning : () => {};
      this.onComplete = typeof options.onComplete === 'function' ? options.onComplete : () => {};
    }

    _format(sec) {
      const s = Math.max(0, Math.floor(sec));
      const hrs = Math.floor(s / 3600);
      const mins = Math.floor((s % 3600) / 60);
      const rem = s % 60;
      const pad = (n) => String(n).padStart(2, '0');
      return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
    }

    start() {
      this.stop();
      this.render();
      this.intervalId = setInterval(() => {
        if (this.mode === 'countdown') {
          this.remainingSec -= 1;
          if (!this.warned && this.remainingSec > 0 && this.remainingSec <= this.warnBeforeSec) {
            this.warned = true;
            this.onWarning(this.remainingSec);
          }
          this.render();
          this.onTick(this.remainingSec);
          if (this.remainingSec <= 0) {
            this.stop();
            this.onComplete();
          }
        } else {
          this.remainingSec += 1;
          this.render();
          this.onTick(this.remainingSec);
        }
      }, 1000);
    }

    stop() {
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    }

    render() {
      if (!this.container) return;
      const urgent = this.mode === 'countdown' && this.remainingSec <= this.warnBeforeSec;
      this.container.innerHTML = `
        <span class="eh-session-timer" style="
          display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;
          font-family:monospace;font-size:14px;font-weight:700;
          background:${urgent ? '#fef2f2' : '#f1f5f9'};
          color:${urgent ? '#b91c1c' : '#0f172a'};
          border:1px solid ${urgent ? '#fca5a5' : '#cbd5e1'};
        ">
          <span>${this.mode === 'countdown' ? '⏱' : '⏺'}</span>
          <span>${this._format(this.remainingSec)}</span>
        </span>
      `;
    }
  }

  global.EHSessionTimer = SessionTimer;
})(window);
