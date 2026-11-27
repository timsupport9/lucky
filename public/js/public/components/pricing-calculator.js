(function () {
  'use strict';
  var P = window.PublicUI = window.PublicUI || {};
  P.components = P.components || {};
  var esc = (P.format && P.format.esc) || function (v) { return String(v == null ? '' : v); };

  P.components.pricingCalculator = function (data) {
    var item = data || {};
    return '<div class="pub-card eh-pricing-calculator" style="padding:18px;border-radius:12px">' +
      '<strong>' + esc(item.title || item.name || 'pricing-calculator') + '</strong>' +
      (item.subtitle || item.description ? '<p style="margin:6px 0 0;opacity:.8">' + esc(item.subtitle || item.description) + '</p>' : '') +
    '</div>';
  };
})();
