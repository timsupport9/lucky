'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('./errors');

class VerifiableCredentialRegistry {
  constructor({ signingSecret = process.env.CERT_SIGNING_SECRET || 'experthub-credential-signing-key' } = {}) {
    this.signingSecret = signingSecret;
    this.credentials = new Map();
  }

  computeSignature(payloadObj) {
    const canonical = JSON.stringify(payloadObj);
    return crypto.createHmac('sha256', this.signingSecret).update(canonical).digest('hex');
  }

  issueCredential({
    userId,
    recipientName,
    recipientEmail = '',
    issuerId = 'experthub-academy',
    issuerName = 'ExpertHub Academy',
    courseOrProgrammeId,
    title,
    skills = [],
    scorePercent = null
  }) {
    if (!userId || !title || !courseOrProgrammeId) {
      throw new ValidationError('userId, courseOrProgrammeId, and title are required');
    }

    const id = `urn:uuid:${crypto.randomUUID()}`;
    const issuedAt = new Date().toISOString();

    const coreClaims = {
      id,
      userId: String(userId),
      recipientName: String(recipientName || 'Learner'),
      issuerId: String(issuerId),
      issuerName: String(issuerName),
      courseOrProgrammeId: String(courseOrProgrammeId),
      title: String(title),
      skills,
      scorePercent,
      issuedAt
    };

    const proofHash = this.computeSignature(coreClaims);

    const openBadge = {
      '@context': ['https://www.w3.org/2018/credentials/v1', 'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.2.json'],
      id,
      type: ['VerifiableCredential', 'OpenBadgeCredential'],
      issuer: {
        id: `https://experthub.platform/issuers/${encodeURIComponent(issuerId)}`,
        type: 'Profile',
        name: issuerName
      },
      issuanceDate: issuedAt,
      credentialSubject: {
        id: `did:experthub:user:${encodeURIComponent(userId)}`,
        name: coreClaims.recipientName,
        email: recipientEmail || undefined,
        achievement: {
          id: `https://experthub.platform/achievements/${encodeURIComponent(courseOrProgrammeId)}`,
          type: 'Achievement',
          name: title,
          criteria: { narrative: `Successfully completed ${title} on ExpertHub.` },
          tag: skills
        }
      },
      proof: {
        type: 'HmacSha256Signature2024',
        created: issuedAt,
        proofPurpose: 'assertionMethod',
        signatureValue: proofHash
      }
    };

    const record = {
      ...coreClaims,
      proofHash,
      openBadge,
      revoked: false,
      revocationReason: null,
      revokedAt: null
    };

    this.credentials.set(proofHash, record);
    this.credentials.set(id, record);
    return record;
  }

  verify(idOrHash) {
    const rec = this.credentials.get(String(idOrHash).trim());
    if (!rec) {
      return {
        valid: false,
        status: 'not_found',
        reason: 'Credential hash or ID does not exist'
      };
    }

    const recomputed = this.computeSignature({
      id: rec.id,
      userId: rec.userId,
      recipientName: rec.recipientName,
      issuerId: rec.issuerId,
      issuerName: rec.issuerName,
      courseOrProgrammeId: rec.courseOrProgrammeId,
      title: rec.title,
      skills: rec.skills,
      scorePercent: rec.scorePercent,
      issuedAt: rec.issuedAt
    });

    if (recomputed !== rec.proofHash) {
      return {
        valid: false,
        status: 'tampered',
        reason: 'Cryptographic signature mismatch'
      };
    }

    if (rec.revoked) {
      return {
        valid: false,
        status: 'revoked',
        revokedAt: rec.revokedAt,
        reason: rec.revocationReason || 'Credential revoked by issuer',
        credential: rec.openBadge
      };
    }

    return {
      valid: true,
      status: 'active',
      proofHash: rec.proofHash,
      issuedAt: rec.issuedAt,
      credential: rec.openBadge
    };
  }

  revoke(idOrHash, reason = 'Revoked by issuing authority') {
    const rec = this.credentials.get(String(idOrHash).trim());
    if (!rec) throw new NotFoundError('Credential not found');
    rec.revoked = true;
    rec.revocationReason = reason;
    rec.revokedAt = new Date().toISOString();
    return rec;
  }

  listForUser(userId) {
    const seen = new Set();
    const out = [];
    for (const rec of this.credentials.values()) {
      if (String(rec.userId) === String(userId) && !seen.has(rec.id)) {
        seen.add(rec.id);
        out.push(rec);
      }
    }
    return out;
  }
}

const verifiableCredentialRegistry = new VerifiableCredentialRegistry();

module.exports = {
  VerifiableCredentialRegistry,
  verifiableCredentialRegistry
};
