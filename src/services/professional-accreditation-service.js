'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * ProfessionalAccreditationService
 * Domain: Archive Ported: Learning, Labs & Intelligence
 * Summary: Institutional licensing, accreditation renewals, and regulatory standards
 * Permissions: professional-accreditation:read, professional-accreditation:write
 */
class ProfessionalAccreditationService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM professional_accreditation WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
        [actor.tenantId || null, limit]
      );
      return Array.isArray(rows) ? rows : (rows.rows || []);
    }
    return Array.from(this.records.values())
      .filter((r) => !actor.tenantId || r.tenantId === actor.tenantId)
      .slice(0, limit);
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('ProfessionalAccreditation record not found');
    return item;
  }
}

module.exports = { ProfessionalAccreditationService };
