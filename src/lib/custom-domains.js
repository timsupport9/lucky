'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('./errors');

function normalizeHostname(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
}

class CustomDomainManager {
  constructor() {
    this.domainsByHost = new Map();
  }

  registerDomain({ institutionId, hostname }) {
    const cleanInst = String(institutionId || '').trim();
    const host = normalizeHostname(hostname);
    if (!cleanInst) throw new ValidationError('institutionId is required');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) {
      throw new ValidationError('Valid custom hostname (e.g. academy.partner.ac.ke) is required');
    }

    const token = `eh-verify-${crypto.randomBytes(12).toString('hex')}`;
    const record = {
      id: `dom_${crypto.randomBytes(8).toString('hex')}`,
      institutionId: cleanInst,
      hostname: host,
      verificationToken: token,
      txtRecordName: `_experthub-challenge.${host}`,
      cnameTarget: 'edge.experthub.platform',
      verified: false,
      sslStatus: 'pending_verification',
      verifiedAt: null,
      createdAt: new Date().toISOString()
    };

    this.domainsByHost.set(host, record);
    return record;
  }

  verifyDomain(hostname, { dnsTxtRecords = [] } = {}) {
    const host = normalizeHostname(hostname);
    const record = this.domainsByHost.get(host);
    if (!record) throw new NotFoundError('Custom domain registration not found');

    const records = Array.isArray(dnsTxtRecords) ? dnsTxtRecords : [];
    const matched = records.some((txt) => String(txt).trim() === record.verificationToken);
    if (!matched) {
      return {
        verified: false,
        hostname: host,
        expectedToken: record.verificationToken,
        reason: 'TXT verification record not yet detected'
      };
    }

    record.verified = true;
    record.sslStatus = 'active_tls';
    record.verifiedAt = new Date().toISOString();
    return {
      verified: true,
      domain: record
    };
  }

  resolveTenantByHost(hostname) {
    const host = normalizeHostname(hostname);
    const record = this.domainsByHost.get(host);
    if (!record || !record.verified) return null;
    return {
      institutionId: record.institutionId,
      hostname: record.hostname,
      sslStatus: record.sslStatus
    };
  }

  listByInstitution(institutionId) {
    return Array.from(this.domainsByHost.values()).filter(
      (d) => String(d.institutionId) === String(institutionId)
    );
  }
}

const customDomainManager = new CustomDomainManager();

module.exports = {
  normalizeHostname,
  CustomDomainManager,
  customDomainManager
};
