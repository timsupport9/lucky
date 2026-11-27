'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { roundMoney } = require('../lib/currency');
const { promoCodeEngine } = require('../lib/promo-codes');

function createInvoicesRouter() {
  const router = express.Router();
  const invoices = new Map();

  router.get('/', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    const isAdmin = req.user.role === 'admin' || req.user.role === 'finance';
    const items = Array.from(invoices.values()).filter((inv) => isAdmin || inv.userId === uid);
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, (req, res, next) => {
    try {
      const description = String(req.body.description || 'Platform Service').trim();
      const currency = String(req.body.currency || 'KES').toUpperCase();
      const subtotal = roundMoney(req.body.amount, currency);
      const taxRate = Math.max(0, Math.min(0.5, Number(req.body.taxRate ?? 0)));
      const promoCode = req.body.promoCode ? String(req.body.promoCode).trim() : null;

      if (!(subtotal > 0)) {
        throw new ValidationError('Invoice amount must be greater than zero');
      }

      let discountAmount = 0;
      let discountedSubtotal = subtotal;
      if (promoCode) {
        const applied = promoCodeEngine.applyDiscount(promoCode, subtotal, currency);
        discountAmount = applied.discountAmount;
        discountedSubtotal = applied.finalAmount;
      }

      const taxAmount = roundMoney(discountedSubtotal * taxRate, currency);
      const totalAmount = roundMoney(discountedSubtotal + taxAmount, currency);

      const id = `inv_${crypto.randomBytes(5).toString('hex')}`;
      const record = {
        id,
        number: `INV-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        userId: String(req.user.id),
        description,
        currency,
        subtotal,
        discountAmount,
        promoCode: promoCode ? promoCode.toUpperCase() : null,
        taxAmount,
        totalAmount,
        status: 'issued',
        createdAt: new Date().toISOString()
      };

      invoices.set(id, record);
      return res.status(201).json({ ok: true, invoice: record });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', requireAuth, (req, res, next) => {
    const inv = invoices.get(req.params.id);
    if (!inv) return next(new NotFoundError('Invoice not found'));
    const isAdmin = req.user.role === 'admin' || req.user.role === 'finance';
    if (!isAdmin && inv.userId !== String(req.user.id)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not authorized to view invoice' } });
    }
    return res.json({ ok: true, invoice: inv });
  });

  return router;
}

module.exports = createInvoicesRouter;
