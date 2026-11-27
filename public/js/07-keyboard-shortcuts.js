/**
 * ExpertHub Keyboard Shortcuts Registry (07-keyboard-shortcuts.js)
 * Provides accessible global shortcuts (/ to focus search, Esc to close modals/drawers,
 * ? to display shortcut cheat-sheet) and course video player controls.
 */
(function (global) {
  'use strict';

  class KeyboardShortcutManager {
    constructor() {
      this.shortcuts = new Map();
      this.enabled = true;
      this._boundHandler = this._handleKeyDown.bind(this);
    }

    init() {
      document.addEventListener('keydown', this._boundHandler);
      this._registerDefaults();
      return this;
    }

    destroy() {
      document.removeEventListener('keydown', this._boundHandler);
    }

    _isTypingTarget(target) {
      if (!target) return false;
      const tag = (target.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (target.isContentEditable) return true;
      return false;
    }

    register(combo, description, handler, options = {}) {
      const normalized = combo.toLowerCase().trim();
      this.shortcuts.set(normalized, {
        combo: normalized,
        description,
        handler,
        allowInInput: Boolean(options.allowInInput),
        category: options.category || 'General'
      });
      return () => this.shortcuts.delete(normalized);
    }

    _eventToCombo(e) {
      const parts = [];
      if (e.ctrlKey || e.metaKey) parts.push('mod');
      if (e.altKey) parts.push('alt');
      if (e.shiftKey && e.key.length > 1) parts.push('shift');
      const key = e.key === ' ' ? 'space' : e.key.toLowerCase();
      parts.push(key);
      return parts.join('+');
    }

    _handleKeyDown(e) {
      if (!this.enabled) return;
      const combo = this._eventToCombo(e);
      const entry = this.shortcuts.get(combo);
      if (!entry) return;

      if (!entry.allowInInput && this._isTypingTarget(e.target)) {
        return;
      }

      try {
        const handled = entry.handler(e);
        if (handled !== false) {
          e.preventDefault();
        }
      } catch (err) {
        console.error(`[EHShortcuts] Error executing "${combo}":`, err);
      }
    }

    _registerDefaults() {
      this.register('/', 'Focus global search bar', () => {
        const searchInput = document.querySelector(
          '#globalSearchInput, [data-global-search], input[type="search"], .public-search-input'
        );
        if (searchInput) {
          searchInput.focus();
          if (typeof searchInput.select === 'function') searchInput.select();
          return true;
        }
        return false;
      }, { category: 'Navigation' });

      this.register('escape', 'Close active modal, dialog, or mobile menu', () => {
        if (global.EHModalManager && global.EHModalManager.hasOpenModal()) {
          global.EHModalManager.closeTop();
          return true;
        }
        const openModal = document.querySelector('.modal.open, .modal.show, [role="dialog"][aria-hidden="false"]');
        if (openModal) {
          openModal.classList.remove('open', 'show');
          openModal.setAttribute('aria-hidden', 'true');
          return true;
        }
        const drawer = document.querySelector('.sidebar.open, .mobile-nav.open');
        if (drawer) {
          drawer.classList.remove('open');
          return true;
        }
        return false;
      }, { allowInInput: true, category: 'Navigation' });

      this.register('?', 'Show keyboard shortcuts help', () => {
        this.showHelpModal();
        return true;
      }, { category: 'Navigation' });

      // Media player shortcuts when a course <video> is present
      this.register('k', 'Play / Pause course video', () => {
        const video = document.querySelector('.course-player video, #courseVideoPlayer');
        if (!video) return false;
        if (video.paused) video.play();
        else video.pause();
        return true;
      }, { category: 'Course Player' });

      this.register('j', 'Rewind video 10 seconds', () => {
        const video = document.querySelector('.course-player video, #courseVideoPlayer');
        if (!video) return false;
        video.currentTime = Math.max(0, video.currentTime - 10);
        return true;
      }, { category: 'Course Player' });

      this.register('l', 'Forward video 10 seconds', () => {
        const video = document.querySelector('.course-player video, #courseVideoPlayer');
        if (!video) return false;
        video.currentTime = Math.min(video.duration || video.currentTime + 10, video.currentTime + 10);
        return true;
      }, { category: 'Course Player' });

      this.register('m', 'Mute / Unmute video', () => {
        const video = document.querySelector('.course-player video, #courseVideoPlayer');
        if (!video) return false;
        video.muted = !video.muted;
        return true;
      }, { category: 'Course Player' });
    }

    showHelpModal() {
      const grouped = {};
      this.shortcuts.forEach((item) => {
        if (!grouped[item.category]) grouped[item.category] = [];
        grouped[item.category].push(item);
      });

      const sectionsHtml = Object.keys(grouped)
        .map((cat) => {
          const rows = grouped[cat]
            .map(
              (s) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.2);">
                <span>${s.description}</span>
                <kbd style="background:#1e293b;color:#f8fafc;padding:3px 8px;border-radius:4px;font-size:12px;font-family:monospace;">${s.combo.toUpperCase()}</kbd>
              </div>`
            )
            .join('');
          return `<h4 style="margin:14px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;opacity:.75;">${cat}</h4>${rows}`;
        })
        .join('');

      if (global.EHModalManager) {
        global.EHModalManager.open({
          id: 'eh-shortcuts-help-modal',
          title: global.t ? global.t('shortcuts.title') : 'Keyboard Shortcuts',
          bodyHtml: `<div>${sectionsHtml}</div>`,
          size: 'md'
        });
      }
    }
  }

  global.EHShortcuts = new KeyboardShortcutManager();
})(window);
