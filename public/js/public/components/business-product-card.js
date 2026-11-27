(function () {
  'use strict';
  var P = window.PublicUI = window.PublicUI || {};
  P.components = P.components || {};
  var esc = (P.format && P.format.esc) || function (v) { return String(v == null ? '' : v); };

  P.components.businessProductCard = function (data) {
    var item = data || {};
    return '<div class="pub-card eh-business-product-card" style="padding:18px;border-radius:12px">' +
      '<strong>' + esc(item.title || item.name || 'business-product-card') + '</strong>' +
      (item.subtitle || item.description ? '<p style="margin:6px 0 0;opacity:.8">' + esc(item.subtitle || item.description) + '</p>' : '') +
    '</div>';
  };
})();
