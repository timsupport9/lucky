(function () {
  'use strict';
  var P = window.PublicUI = window.PublicUI || {};
  P.components = P.components || {};
  var esc = (P.format && P.format.esc) || function (v) { return String(v == null ? '' : v); };

  P.components.recommendationSection = function (data) {
    var item = data || {};
    return '<div class="pub-card eh-recommendation-section" style="padding:18px;border-radius:12px">' +
      '<strong>' + esc(item.title || item.name || 'recommendation-section') + '</strong>' +
      (item.subtitle || item.description ? '<p style="margin:6px 0 0;opacity:.8">' + esc(item.subtitle || item.description) + '</p>' : '') +
    '</div>';
  };
})();
