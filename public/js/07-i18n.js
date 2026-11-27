/**
 * ExpertHub Internationalization Engine (07-i18n.js)
 * Supports dynamic JSON dictionary loading, parameter interpolation,
 * pluralization rules, DOM attribute translation (data-i18n), and
 * Intl.NumberFormat / Intl.DateTimeFormat currency & date formatting.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'eh_locale';
  const FALLBACK_LOCALE = 'en';

  const INLINE_FALLBACK = {
    'common.loading': 'Loading...',
    'common.save': 'Save Changes',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.confirm': 'Confirm',
    'common.search': 'Search...',
    'common.retry': 'Retry',
    'common.close': 'Close',
    'nav.dashboard': 'Dashboard',
    'nav.courses': 'Courses',
    'nav.experts': 'Experts',
    'nav.consultations': 'Consultations',
    'nav.wallet': 'Wallet',
    'nav.notifications': 'Notifications',
    'nav.settings': 'Settings'
  };

  class EHi18n {
    constructor() {
      this.locale = this._detectInitialLocale();
      this.fallbackLocale = FALLBACK_LOCALE;
      this.dictionaries = {
        en: Object.assign({}, INLINE_FALLBACK)
      };
      this.listeners = new Set();
    }

    _detectInitialLocale() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return saved;
        const navLang = (navigator.language || 'en').split('-')[0].toLowerCase();
        return ['en', 'sw', 'fr'].includes(navLang) ? navLang : FALLBACK_LOCALE;
      } catch (_) {
        return FALLBACK_LOCALE;
      }
    }

    async init(locale) {
      const target = locale || this.locale;
      await this.loadLocale(FALLBACK_LOCALE);
      if (target !== FALLBACK_LOCALE) {
        await this.loadLocale(target);
      }
      this.locale = target;
      this.translateDOM();
      return this;
    }

    async loadLocale(locale) {
      if (!locale) return;
      try {
        const res = await fetch(`/locales/${encodeURIComponent(locale)}.json`, {
          headers: { Accept: 'application/json' }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        this.dictionaries[locale] = Object.assign({}, this.dictionaries[locale] || {}, data);
      } catch (err) {
        console.warn(`[EHi18n] Could not load locale "${locale}":`, err.message);
      }
    }

    async setLocale(locale) {
      if (!locale) return;
      if (!this.dictionaries[locale]) {
        await this.loadLocale(locale);
      }
      this.locale = locale;
      try {
        localStorage.setItem(STORAGE_KEY, locale);
        document.documentElement.setAttribute('lang', locale);
      } catch (_) {}
      this.translateDOM();
      this.listeners.forEach((fn) => {
        try {
          fn(locale);
        } catch (_) {}
      });
    }

    t(key, params = {}, count = null) {
      const dict = this.dictionaries[this.locale] || {};
      const fallback = this.dictionaries[this.fallbackLocale] || INLINE_FALLBACK;

      let lookupKey = key;
      if (typeof count === 'number') {
        const pluralSuffix = count === 0 ? '.zero' : count === 1 ? '.one' : '.other';
        if (dict[key + pluralSuffix] !== undefined || fallback[key + pluralSuffix] !== undefined) {
          lookupKey = key + pluralSuffix;
        }
        params = Object.assign({ count }, params);
      }

      let text = dict[lookupKey] !== undefined ? dict[lookupKey] : fallback[lookupKey];
      if (text === undefined) {
        text = dict[key] !== undefined ? dict[key] : fallback[key];
      }
      if (text === undefined) {
        return key;
      }

      return String(text).replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, token) => {
        return params[token] !== undefined && params[token] !== null ? String(params[token]) : '';
      });
    }

    formatCurrency(amount, currency = 'KES', localeOverride = null) {
      const loc = localeOverride || (this.locale === 'sw' ? 'sw-KE' : this.locale === 'fr' ? 'fr-FR' : 'en-KE');
      const num = Number(amount) || 0;
      try {
        return new Intl.NumberFormat(loc, {
          style: 'currency',
          currency,
          minimumFractionDigits: currency === 'KES' ? 0 : 2,
          maximumFractionDigits: 2
        }).format(num);
      } catch (_) {
        return `${currency} ${num.toFixed(2)}`;
      }
    }

    formatDate(dateInput, options = { dateStyle: 'medium' }, localeOverride = null) {
      if (!dateInput) return '';
      const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
      if (Number.isNaN(d.getTime())) return String(dateInput);
      const loc = localeOverride || this.locale;
      try {
        return new Intl.DateTimeFormat(loc, options).format(d);
      } catch (_) {
        return d.toLocaleDateString();
      }
    }

    formatRelativeTime(dateInput) {
      const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
      if (Number.isNaN(d.getTime())) return '';
      const diffSec = Math.round((d.getTime() - Date.now()) / 1000);
      const absSec = Math.abs(diffSec);
      const rtf = typeof Intl !== 'undefined' && Intl.RelativeTimeFormat
        ? new Intl.RelativeTimeFormat(this.locale, { numeric: 'auto' })
        : null;

      if (!rtf) return this.formatDate(d);
      if (absSec < 60) return rtf.format(diffSec, 'second');
      if (absSec < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
      if (absSec < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
      if (absSec < 2592000) return rtf.format(Math.round(diffSec / 86400), 'day');
      return this.formatDate(d);
    }

    translateDOM(root = document) {
      if (!root || !root.querySelectorAll) return;
      root.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (key) el.textContent = this.t(key);
      });
      root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (key) el.setAttribute('placeholder', this.t(key));
      });
      root.querySelectorAll('[data-i18n-title]').forEach((el) => {
        const key = el.getAttribute('data-i18n-title');
        if (key) el.setAttribute('title', this.t(key));
      });
    }

    onChange(fn) {
      if (typeof fn === 'function') this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }
  }

  global.EHi18n = new EHi18n();
  global.t = (key, params, count) => global.EHi18n.t(key, params, count);
})(window);
