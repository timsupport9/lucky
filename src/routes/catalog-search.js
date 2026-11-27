'use strict';

const express = require('express');
const { searchIndex } = require('../lib/search-index');
const { normalizePagination } = require('../lib/validators');

function createCatalogSearchRouter({ seedDefault = true } = {}) {
  const router = express.Router();

  if (seedDefault) {
    searchIndex.indexDocuments('courses', [
      { id: 'crs-node', title: 'Node.js & Express Architecture', category: 'Backend' },
      { id: 'crs-pg', title: 'PostgreSQL Performance & Indexing', category: 'Databases' },
      { id: 'crs-sec', title: 'API Security, Auth & Rate Limiting', category: 'Security' }
    ]);
    searchIndex.indexDocuments('experts', [
      { id: 'exp-1', name: 'Dr. Wanjiku Mwangi', category: 'Systems & Architecture' },
      { id: 'exp-2', name: 'Samuel Kamau', category: 'Product & FinTech' }
    ]);
  }

  router.get('/', (req, res) => {
    const q = req.query.q ? String(req.query.q) : '';
    const type = req.query.type ? String(req.query.type) : 'all';
    const { limit, offset } = normalizePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
    const result = searchIndex.search({ q, type, limit, offset });
    return res.json({ ok: true, query: q, type, ...result });
  });

  return router;
}

module.exports = createCatalogSearchRouter;
