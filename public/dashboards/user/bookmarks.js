/**
 * ExpertHub Learner Study Bookmarks (public/dashboards/user/bookmarks.js)
 * Quick-reference bookmarks for lessons, timestamps, and study guides.
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const UserBookmarksView = {
    render(container, bookmarks = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const items = Array.isArray(bookmarks) ? bookmarks : [];
      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Saved Study Bookmarks</h2>
          <div id="eh-bookmarks-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;"></div>
        </div>
      `;

      const grid = target.querySelector('#eh-bookmarks-grid');
      if (items.length === 0 && global.EHEmptyState) {
        global.EHEmptyState.mount(grid, {
          icon: '🔖',
          title: 'No Bookmarks Yet',
          description: 'Bookmark key lessons, timestamps, or articles while studying to return here quickly.'
        });
        return;
      }

      grid.innerHTML = items
        .map(
          (b) => `
          <div style="border:1px solid #e2e8f0;border-radius:10px;padding:16px;background:#fff;">
            <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:#2563eb;margin-bottom:4px;">${esc(b.kind || 'Lesson')}</div>
            <div style="font-weight:600;font-size:15px;margin-bottom:6px;">${esc(b.title || 'Untitled Bookmark')}</div>
            <div style="font-size:12.5px;color:#64748b;">${esc(b.subtitle || '')}</div>
          </div>`
        )
        .join('');
    }
  };

  global.EHUserBookmarksView = UserBookmarksView;
})(window);
