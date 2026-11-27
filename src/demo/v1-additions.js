'use strict';

const { demo } = require('./_base');

function ensureCollection(domain) {
  demo.v1Collections = demo.v1Collections || {};
  if (!demo.v1Collections[domain]) {
    demo.v1Collections[domain] = [
      {
        id: 1,
        code: `${domain.toUpperCase().slice(0, 6)}-001`,
        title: `Sample ${domain.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} Record`,
        status: 'active',
        amount: 150,
        currency: 'USD',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }
  return demo.v1Collections[domain];
}

module.exports = async function v1AdditionsDemo(req, res, p) {
  const { method } = req;

  const v1Match = p.match(/^\/v1\/([a-z0-9-]+)(?:\/([^/]+))?(?:\/([a-z0-9-]+))?$/i);
  const surfaceMatch = p.match(/^\/(digital-marketplace|business-opportunities|service-packages|career-pathways|supplier-directory|expert\/[a-z0-9-]+|institution\/[a-z0-9-]+)$/i);

  if (!v1Match && !surfaceMatch) return false;

  const domain = v1Match ? v1Match[1] : surfaceMatch[1].replace(/\//g, '_');
  const itemId = v1Match ? v1Match[2] : null;
  const subAction = v1Match ? v1Match[3] : null;
  const list = ensureCollection(domain);

  if (domain === 'offline-engine' && (itemId === 'sync' || subAction === 'sync') && method === 'POST') {
    const ops = Array.isArray(req.body?.operations) ? req.body.operations : [];
    return res.json({ ok: true, synced: ops.length, conflicts: [], server_time: new Date().toISOString() }), true;
  }

  if (method === 'GET') {
    if (itemId && itemId !== 'stats' && itemId !== 'summary') {
      const found = list.find(x => String(x.id) === String(itemId));
      if (!found) return res.status(404).json({ error: 'Not found' }), true;
      return res.json({ ok: true, item: found, data: found }), true;
    }
    return res.json({ ok: true, items: list, data: list, total: list.length }), true;
  }

  if (method === 'POST') {
    const created = {
      id: list.length + 1,
      status: 'active',
      ...(req.body || {}),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    list.unshift(created);
    return res.status(201).json({ ok: true, item: created, data: created }), true;
  }

  if (method === 'PUT' || method === 'PATCH') {
    const idx = list.findIndex(x => String(x.id) === String(itemId));
    if (idx === -1) return res.status(404).json({ error: 'Not found' }), true;
    list[idx] = { ...list[idx], ...(req.body || {}), updated_at: new Date().toISOString() };
    return res.json({ ok: true, item: list[idx], data: list[idx] }), true;
  }

  if (method === 'DELETE') {
    const idx = list.findIndex(x => String(x.id) === String(itemId));
    if (idx !== -1) list.splice(idx, 1);
    return res.json({ ok: true, deleted: true }), true;
  }

  return false;
};
