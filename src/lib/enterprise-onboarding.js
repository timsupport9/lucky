'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('./errors');

function parseCsvRows(csvText) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new ValidationError('CSV must include a header row and at least one data row');
  }
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const obj = { _rowNumber: i + 1 };
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] !== undefined ? cols[idx] : '';
    });
    rows.push(obj);
  }
  return rows;
}

class EnterpriseOnboardingManager {
  constructor() {
    this.ssoConfigs = new Map();
    this.onboardingJobs = new Map();
    this.provisionedTrainees = new Map();
  }

  configureSso({
    institutionId,
    protocol = 'oidc',
    issuerUrl,
    clientId = '',
    metadataUrl = '',
    allowedDomains = [],
    autoProvision = true,
    enabled = true
  }) {
    if (!institutionId || !issuerUrl) {
      throw new ValidationError('institutionId and issuerUrl are required for SSO configuration');
    }
    const normalizedDomains = (Array.isArray(allowedDomains) ? allowedDomains : String(allowedDomains).split(','))
      .map((d) => String(d).trim().toLowerCase().replace(/^@/, ''))
      .filter(Boolean);

    const cfg = {
      id: `sso_${crypto.randomBytes(8).toString('hex')}`,
      institutionId: String(institutionId),
      protocol: String(protocol).toLowerCase(),
      issuerUrl: String(issuerUrl).trim(),
      clientId: String(clientId || '').trim(),
      metadataUrl: String(metadataUrl || '').trim(),
      allowedDomains: normalizedDomains,
      autoProvision: Boolean(autoProvision),
      enabled: Boolean(enabled),
      updatedAt: new Date().toISOString()
    };
    this.ssoConfigs.set(String(institutionId), cfg);
    return cfg;
  }

  getSsoConfig(institutionId) {
    const cfg = this.ssoConfigs.get(String(institutionId));
    if (!cfg) throw new NotFoundError('SSO configuration not found for institution');
    return cfg;
  }

  authenticateSsoAssertion({ institutionId, email, fullName = '', externalId = '', role = 'user' }) {
    const cfg = this.getSsoConfig(institutionId);
    if (!cfg.enabled) {
      throw new ValidationError('SSO is currently disabled for this institution');
    }
    const cleanEmail = String(email || '').trim().toLowerCase();
    const domain = cleanEmail.includes('@') ? cleanEmail.split('@')[1] : '';
    if (cfg.allowedDomains.length > 0 && !cfg.allowedDomains.includes(domain)) {
      throw new ValidationError(`Email domain "${domain}" is not allowed for this institution SSO`);
    }

    const userId = externalId ? `sso_${externalId}` : `usr_${crypto.createHash('sha256').update(cleanEmail).digest('hex').slice(0, 12)}`;
    const user = {
      id: userId,
      email: cleanEmail,
      name: fullName || cleanEmail.split('@')[0],
      role,
      institution_id: String(institutionId),
      authMethod: `sso:${cfg.protocol}`,
      provisionedAt: new Date().toISOString()
    };

    if (cfg.autoProvision) {
      this.provisionedTrainees.set(`${institutionId}:${cleanEmail}`, user);
    }

    return {
      user,
      ssoProtocol: cfg.protocol,
      issuerUrl: cfg.issuerUrl
    };
  }

  processBulkCsv({ institutionId, actorId, cohortId = null, csvText = '', rows = null }) {
    if (!institutionId) throw new ValidationError('institutionId is required');
    const parsedRows = Array.isArray(rows) ? rows : parseCsvRows(csvText);

    const imported = [];
    const errors = [];

    parsedRows.forEach((row, index) => {
      const rowNum = row._rowNumber || index + 2;
      const email = String(row.email || '').trim().toLowerCase();
      const name = String(row.name || row.full_name || '').trim();
      const role = String(row.role || 'user').trim().toLowerCase();
      const studentId = String(row.student_id || row.sis_id || '').trim();

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        errors.push({ row: rowNum, email, reason: 'Invalid or missing email address' });
        return;
      }
      if (!name) {
        errors.push({ row: rowNum, email, reason: 'Missing trainee/staff name' });
        return;
      }

      const record = {
        id: `tr_${crypto.randomBytes(8).toString('hex')}`,
        institutionId: String(institutionId),
        cohortId: cohortId || (row.cohort_id ? String(row.cohort_id) : null),
        studentId: studentId || null,
        email,
        name,
        role: ['user', 'expert', 'institution_admin'].includes(role) ? role : 'user',
        createdAt: new Date().toISOString()
      };
      this.provisionedTrainees.set(`${institutionId}:${email}`, record);
      imported.push(record);
    });

    const job = {
      id: `bulk_${crypto.randomBytes(8).toString('hex')}`,
      institutionId: String(institutionId),
      actorId: String(actorId),
      cohortId: cohortId || null,
      totalRows: parsedRows.length,
      importedCount: imported.length,
      failedCount: errors.length,
      imported,
      errors,
      status: errors.length === 0 ? 'completed' : imported.length > 0 ? 'completed_with_errors' : 'failed',
      createdAt: new Date().toISOString()
    };

    this.onboardingJobs.set(job.id, job);
    return job;
  }

  listJobsForInstitution(institutionId) {
    return Array.from(this.onboardingJobs.values())
      .filter((j) => String(j.institutionId) === String(institutionId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

const enterpriseOnboardingManager = new EnterpriseOnboardingManager();

module.exports = {
  parseCsvRows,
  EnterpriseOnboardingManager,
  enterpriseOnboardingManager
};
