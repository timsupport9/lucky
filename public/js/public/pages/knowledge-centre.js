(function () {
  'use strict';
  var P = window.PublicUI = window.PublicUI || {};
  P.pages = P.pages || {};
  var F = P.format || {
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); },
    empty: function (m) { return '<p>' + m + '</p>'; }
  };

  function render() {
    try { appPhase = 'landing'; } catch (_) {}
    if (P.ensureStyles) P.ensureStyles();
    var root = document.getElementById('app-root');
    if (!root) return;
    root.innerHTML =
      '<div class="landing">' +
        (P.components && P.components.navbar ? P.components.navbar('knowledge-centre') : '') +
        '<div class="pub-page" style="max-width:1080px">' +
          '<h1 class="section-title">Knowledge Centre</h1>' +
          '<p class="section-sub">Explore knowledge centre on ExpertHub.</p>' +
          '<div class="pub-grid" id="pub_knowledgeCentre_grid" style="gap:16px;margin-top:24px"></div>' +
        '</div>' +
        (P.components && P.components.footer ? P.components.footer() : '') +
      '</div>';
    if (P.bindGoto) P.bindGoto(root);
    load();
  }

  async function load() {
    var el = document.getElementById('pub_knowledgeCentre_grid');
    if (!el) return;
    try {
      var res = await fetch('/api/knowledge-centre');
      var data = res.ok ? await res.json() : { items: [] };
      var items = Array.isArray(data.items) ? data.items : [];
      el.innerHTML = items.length
        ? items.map(function (it) {
            return '<article class="pub-card" style="padding:18px"><h3>' + F.esc(it.title || it.name || 'Knowledge Centre') + '</h3><p>' + F.esc(it.description || '') + '</p></article>';
          }).join('')
        : F.empty('No knowledge centre available yet.');
    } catch (_) {
      el.innerHTML = F.empty('Unable to load knowledge centre.');
    }
  }

  P.pages['knowledge-centre'] = { render: render, load: load };
})();
