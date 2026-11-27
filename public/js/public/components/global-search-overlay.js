(function () {
  'use strict';
  var P = window.PublicUI = window.PublicUI || {};
  P.components = P.components || {};
  var esc = (P.format && P.format.esc) || function (v) { return String(v == null ? '' : v); };

  P.components.globalSearchOverlay = function (data) {
    var item = data || {};
    return '<div class="pub-card eh-global-search-overlay" style="padding:18px;border-radius:12px">' +
      '<strong>' + esc(item.title || item.name || 'global-search-overlay') + '</strong>' +
      (item.subtitle || item.description ? '<p style="margin:6px 0 0;opacity:.8">' + esc(item.subtitle || item.description) + '</p>' : '') +
    '</div>';
  };
})();
