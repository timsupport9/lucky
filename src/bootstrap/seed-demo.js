'use strict';

const logger = require('../lib/logger');

const DEMO_FIXTURES = {
  users: [
    { id: 'demo-user-1', name: 'Amina Wanjiku', email: 'amina.demo@experthub.local', role: 'user' },
    { id: 'demo-expert-1', name: 'Dr. Samuel Ochieng', email: 'samuel.expert@experthub.local', role: 'expert' },
    { id: 'demo-inst-1', name: 'Nairobi Tech Institute', email: 'admin@nairobitech.demo', role: 'institution_admin' }
  ],
  courses: [
    { id: 'crs-101', title: 'Full-Stack Web Systems & API Design', category: 'Engineering', price: 2500, currency: 'KES' },
    { id: 'crs-102', title: 'Applied Data Analytics & Decision Modelling', category: 'Data', price: 3000, currency: 'KES' }
  ],
  consultations: [
    { id: 'cns-201', user_id: 'demo-user-1', expert_id: 'demo-expert-1', title: 'Career & Architecture Review', status: 'confirmed' }
  ]
};

async function seedDemo(db = null) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed demo data in production without ALLOW_DEMO_SEED=true');
  }

  logger.info('demo_seed_started', {
    users: DEMO_FIXTURES.users.length,
    courses: DEMO_FIXTURES.courses.length,
    consultations: DEMO_FIXTURES.consultations.length
  });

  if (db && typeof db.query === 'function') {
    for (const c of DEMO_FIXTURES.courses) {
      await db.query(
        `INSERT INTO courses (id, title, category, price, currency)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [c.id, c.title, c.category, c.price, c.currency]
      ).catch(() => {});
    }
  }

  return DEMO_FIXTURES;
}

module.exports = { DEMO_FIXTURES, seedDemo };
