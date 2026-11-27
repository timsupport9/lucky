'use strict';

const BUNDLES = Object.freeze({
  en: {
    'nav.dashboard': 'Dashboard',
    'nav.courses': 'Courses',
    'nav.consultations': 'Consultations',
    'action.save': 'Save Changes',
    'action.cancel': 'Cancel'
  },
  sw: {
    'nav.dashboard': 'Dashibodi',
    'nav.courses': 'Kozi',
    'nav.consultations': 'Mashauriano',
    'action.save': 'Hifadhi Mabadiliko',
    'action.cancel': 'Ghairi'
  },
  fr: {
    'nav.dashboard': 'Tableau de bord',
    'nav.courses': 'Cours',
    'nav.consultations': 'Consultations',
    'action.save': 'Enregistrer',
    'action.cancel': 'Annuler'
  }
});

function translate(key, locale = 'en', params = {}) {
  const lang = String(locale || 'en').trim().toLowerCase().slice(0, 2);
  const dict = BUNDLES[lang] || BUNDLES.en;
  let template = dict[key] || BUNDLES.en[key] || String(key);

  for (const [k, v] of Object.entries(params || {})) {
    template = template.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
  }
  return template;
}

function getSupportedLocales() {
  return Object.keys(BUNDLES);
}

module.exports = { BUNDLES, translate, getSupportedLocales };
