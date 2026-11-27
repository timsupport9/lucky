'use strict';

const { Readable } = require('stream');

function safeText(value, max = 110) {
  return String(value == null ? '' : value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/[\\()]/g, '\\$&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function pdfColor(value, fallback) {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(value || ''));
  const hex = match ? match[1] : fallback;
  return [0, 2, 4].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
}

function certificatePdfStream(certificate, palette = {}) {
  const c = certificate || {};
  const primary = pdfColor(palette.primary_color, '243B53');
  const accent = pdfColor(palette.accent_color, '159D82');
  const lines = [
    ['EXPERTHUB', 27, 748, primary, 'F2'],
    ['CERTIFICATE OF ACHIEVEMENT', 19, 690, primary, 'F2'],
    ['This certificate is proudly presented to', 12, 635, '0.25 0.29 0.34', 'F1'],
    [safeText(c.trainee_name || c.name || 'Learner', 70), 25, 585, primary, 'F2'],
    ['for successful participation in', 12, 535, '0.25 0.29 0.34', 'F1'],
    [safeText(c.programme_title || c.title || 'Professional Programme', 90), 17, 495, accent, 'F2'],
    [`Awarding body: ${safeText(c.awarding_body || c.institution_name || 'ExpertHub', 75)}`, 11, 435, '0.20 0.24 0.29', 'F1'],
    [`Grade: ${safeText(c.grade || 'Not specified', 25)}     CPD points: ${safeText(c.cpd_points ?? 0, 10)}`, 11, 410, '0.20 0.24 0.29', 'F1'],
    [`Certificate serial: ${safeText(c.serial || 'Pending', 65)}`, 10, 350, '0.20 0.24 0.29', 'F1'],
    [`Issued: ${safeText(c.issued_at || c.created_at || new Date().toISOString(), 35)}`, 10, 328, '0.20 0.24 0.29', 'F1'],
    [`Valid until: ${safeText(c.expires_at || 'No expiry specified', 35)}`, 10, 306, '0.20 0.24 0.29', 'F1'],
    [`Verification: ${safeText(c.verification_hash || 'Verify using the certificate serial', 85)}`, 8, 260, '0.35 0.39 0.43', 'F1'],
  ];
  let content = 'q\n0.96 0.97 0.98 rg\n36 36 770 540 re f\nQ\n';
  content += `${primary} RG 2 w 36 36 770 540 re S\n`;
  content += `${accent} RG 3 w 70 720 m 770 720 l S\n`;
  for (const [text, size, y, color, font] of lines) {
    content += `${color} rg BT /${font} ${size} Tf 72 ${y} Td (${safeText(text, 120)}) Tj ET\n`;
  }
  content += '0.45 0.49 0.53 rg BT /F1 9 Tf 72 90 Td (Issued electronically by ExpertHub. Verify authenticity using the certificate serial.) Tj ET\n';

  const objects = [];
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 612] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  objects.push(`<< /Length ${Buffer.byteLength(content, 'ascii')} >>\nstream\n${content}endstream`);

  let pdf = '%PDF-1.4\n%ExpertHub\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Readable.from([Buffer.from(pdf, 'ascii')]);
}

module.exports = { certificatePdfStream };
