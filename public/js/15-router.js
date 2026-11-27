/* ============================================================
   ExpertHub 2.0 — 15-router.js (Harmonised Full-Surface Router)
   ============================================================ */

function routePublic(hash) {
  var P = window.PublicUI;
  if (!P || !P.pages) return false;

  var raw = String(hash || '').replace(/^#/, '');
  var anchor = null;
  var innerHash = raw.indexOf('#', 1);
  if (innerHash !== -1) {
    anchor = raw.slice(innerHash + 1);
    raw = raw.slice(0, innerHash);
  }

  var path = raw.split('?')[0] || '/';
  var qs   = new URLSearchParams(raw.split('?')[1] || '');
  var seg  = path.split('/').filter(Boolean);
  var key  = seg[0] || '';
  var id   = seg[1] ? decodeURIComponent(seg[1]) : null;

  var handled = false;

  const pageMap = {
    'resources':     'resources',
    'about':         'about',
    'contact':       'contact',
    'institutions':  'institutions',
    'marketplace':   'digitalMarketplace',
    'opportunities': 'businessOpportunities',
    'packages':      'servicePackages',
    'services':      'servicePackages',
    'pathways':      'careerPathways',
    'suppliers':     'supplierDirectory',
    'status':        'status',
    'pricing':       'pricing',
    'legal':         'legal',
    'privacy':       'legal',
    'terms':         'legal',
    'faq':           'faq',
    'blog':          'blog',
    'partners':      'partners',
  };

  if (key === 'courses') {
    if (id && P.pages.courseDetail) { P.pages.courseDetail.render({ id }); handled = true; }
    else if (P.pages.courses)       { P.pages.courses.render({ query: qs }); handled = true; }
  } else if (key === 'experts') {
    if (id && P.pages.expertDetail) { P.pages.expertDetail.render({ id }); handled = true; }
    else if (P.pages.experts)       { P.pages.experts.render(); handled = true; }
  } else if (key === 'events') {
    if (id && P.pages.eventDetail)  { P.pages.eventDetail.render({ id }); handled = true; }
    else if (P.pages.events)        { P.pages.events.render(); handled = true; }
  } else if (key === 'verify') {
    if (P.pages.verifyCertificate)  { P.pages.verifyCertificate.render({ serial: id || qs.get('serial') }); handled = true; }
    else if (window.EHVerifyCertificatePage) { window.EHVerifyCertificatePage.render(document.getElementById('app-root'), { serial: id }); handled = true; }
  } else if (pageMap[key]) {
    const target = P.pages[pageMap[key]] || P.pages[key];
    if (target && typeof target.render === 'function') {
      target.render({ id, query: qs });
      handled = true;
    }
  }

  if (!handled) return false;

  if (anchor) {
    setTimeout(function () {
      var el = document.getElementById(anchor);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  } else {
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (_) { window.scrollTo(0, 0); }
  }

  if (P.analytics && typeof P.analytics.track === 'function') {
    try { P.analytics.track('page_view', { path: path }); } catch (_) {}
  }
  return true;
}

async function hydrateActiveDashboardTab(role, tab) {
  try {
    if (role === 'learner' || role === 'user') {
      if (typeof window.hydrateUserTab === 'function') await window.hydrateUserTab(tab);
    } else if (role === 'expert') {
      if (typeof window.hydrateExpertTab === 'function') await window.hydrateExpertTab(tab);
    } else if (role === 'admin') {
      if (typeof window.hydrateAdminTab === 'function') await window.hydrateAdminTab(tab);
    } else if (role === 'institution') {
      if (typeof window.hydrateInstitutionTab === 'function') await window.hydrateInstitutionTab(tab);
    }
  } catch (err) {
    console.warn('[router] tab hydration warning:', tab, err?.message || err);
  }
}

async function route() {
  const hash = location.hash || '#/';

  if (routePublic(hash)) return;

  if (hash === '#/login') return renderLogin();
  if (hash === '#/register') return renderRegister();
  if (hash.startsWith('#/forgot')) return renderForgot();
  if (hash.startsWith('#/reset')) {
    const params = new URLSearchParams(hash.split('?')[1]);
    return renderReset(params.get('token'));
  }
  if (hash.startsWith('#/verify/')) return renderVerify(hash.split('/')[2]);
  if (hash.startsWith('#/setup-account')) {
    const params = new URLSearchParams(hash.split('?')[1]);
    return renderSetupAccount(params.get('email'), params.get('token'));
  }

  if (!authToken) return renderLanding();

  appPhase = 'dashboard';
  if (!currentUser) {
    try {
      const me = await apiCall('/api/auth/me');
      currentUser = me.user;
      currentUserRole = me.user.role;
      S.userIntent = me.user.intent || 'both';
    } catch (_) { return logout(); }
  }

  const needLoad = !S.users.length && !S.consultations.length && !S.courses.length
    && !S.programmes.length && !S.institutions.length;
  if (needLoad) {
    showLoading(true);
    try { await loadAllData(); } finally { showLoading(false); }
  }

  const seg = hash.replace('#/', '').split('/');
  if (seg[1]) activeTab = seg[1];

  await hydrateActiveDashboardTab(currentUserRole, activeTab);
  renderDashboard();
  startPolling();
}

window.addEventListener('hashchange', route);

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'Escape') closeModal();
  if (e.key === '/' && appPhase === 'dashboard') {
    e.preventDefault();
    document.querySelector('input[type=search]')?.focus();
  }
});

(function init() {
  initTheme();
  const savedToken = localStorage.getItem('token');
  const savedRefresh = localStorage.getItem('refresh');
  const savedUser = localStorage.getItem('user');

  if (savedToken) {
    authToken = savedToken;
    refreshToken = savedRefresh;
    try { currentUser = JSON.parse(savedUser); } catch (_) { currentUser = null; }
    currentUserRole = currentUser?.role || null;
    S.userIntent = currentUser?.intent || 'both';
    initializeSocket();
  }
  route();
})();
