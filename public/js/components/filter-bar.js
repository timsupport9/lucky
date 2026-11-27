/**
 * ExpertHub Composable Filter & Search Bar (components/filter-bar.js)
 * Debounced search input, select dropdown filters, active filter chips,
 * and optional URL query string synchronization.
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class FilterBar {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.filters = options.filters || []; // [{ key, label, options: [{ value, label }] }]
      this.placeholder = options.placeholder || 'Search...';
      this.syncUrl = Boolean(options.syncUrl);
      this.onChange = typeof options.onChange === 'function' ? options.onChange : () => {};
      this.state = { q: '' };
      this.debounceTimer = null;

      if (this.syncUrl) {
        this._readFromUrl();
      }
    }

    _readFromUrl() {
      const params = new URLSearchParams(window.location.search);
      if (params.has('q')) this.state.q = params.get('q') || '';
      this.filters.forEach((f) => {
        if (params.has(f.key)) this.state[f.key] = params.get(f.key) || '';
      });
    }

    _writeToUrl() {
      if (!this.syncUrl || !window.history || !window.history.replaceState) return;
      const params = new URLSearchParams(window.location.search);
      Object.keys(this.state).forEach((k) => {
        if (this.state[k]) params.set(k, this.state[k]);
        else params.delete(k);
      });
      const qs = params.toString();
      const nextUrl = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
      window.history.replaceState(null, '', nextUrl);
    }

    _emitChange() {
      this._writeToUrl();
      this.renderChips();
      this.onChange(Object.assign({}, this.state));
    }

    render() {
      if (!this.container) return;
      const selectsHtml = this.filters
        .map((f) => {
          const opts = (f.options || [])
            .map(
              (o) =>
                `<option value="${esc(o.value)}" ${this.state[f.key] === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`
            )
            .join('');
          return `
            <select data-filter-key="${esc(f.key)}" aria-label="${esc(f.label)}"
              style="padding:8px 12px;border-radius:8px;border:1px solid var(--eh-border, #cbd5e1);font-size:13.5px;background:var(--eh-surface, #fff);">
              <option value="">${esc(f.label)}: All</option>
              ${opts}
            </select>
          `;
        })
        .join('');

      this.container.innerHTML = `
        <div class="eh-filter-bar" style="margin-bottom:14px;">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <input type="search" class="eh-fb-search" value="${esc(this.state.q)}" placeholder="${esc(this.placeholder)}"
              style="flex:1;min-width:220px;padding:8px 12px;border-radius:8px;border:1px solid var(--eh-border, #cbd5e1);font-size:13.5px;" />
            ${selectsHtml}
            <button type="button" class="eh-fb-reset"
              style="padding:8px 12px;border-radius:8px;border:1px solid var(--eh-border, #cbd5e1);background:transparent;cursor:pointer;font-size:13px;">
              Reset
            </button>
          </div>
          <div class="eh-fb-chips" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;"></div>
        </div>
      `;

      const searchEl = this.container.querySelector('.eh-fb-search');
      searchEl.addEventListener('input', (e) => {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.state.q = e.target.value.trim();
          this._emitChange();
        }, 280);
      });

      this.container.querySelectorAll('select[data-filter-key]').forEach((sel) => {
        sel.addEventListener('change', (e) => {
          this.state[sel.dataset.filterKey] = e.target.value;
          this._emitChange();
        });
      });

      this.container.querySelector('.eh-fb-reset').addEventListener('click', () => {
        this.state = { q: '' };
        searchEl.value = '';
        this.container.querySelectorAll('select[data-filter-key]').forEach((sel) => (sel.value = ''));
        this._emitChange();
      });

      this.renderChips();
    }

    renderChips() {
      const chipsEl = this.container && this.container.querySelector('.eh-fb-chips');
      if (!chipsEl) return;
      const active = Object.entries(this.state).filter(([, v]) => Boolean(v));
      chipsEl.innerHTML = active
        .map(
          ([k, v]) => `
          <span style="display:inline-flex;align-items:center;gap:6px;background:#e0e7ff;color:#1e3a8a;padding:3px 10px;border-radius:999px;font-size:12px;">
            <span>${esc(k)}: <strong>${esc(v)}</strong></span>
            <button type="button" data-clear-key="${esc(k)}" style="background:none;border:none;cursor:pointer;font-weight:700;color:inherit;">&times;</button>
          </span>`
        )
        .join('');

      chipsEl.querySelectorAll('[data-clear-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.clearKey;
          this.state[key] = '';
          if (key === 'q') {
            const s = this.container.querySelector('.eh-fb-search');
            if (s) s.value = '';
          } else {
            const sel = this.container.querySelector(`select[data-filter-key="${key}"]`);
            if (sel) sel.value = '';
          }
          this._emitChange();
        });
      });
    }
  }

  global.EHFilterBar = FilterBar;
})(window);
