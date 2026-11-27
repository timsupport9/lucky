'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ValidationError } = require('./errors');

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
  ['text/csv', '.csv'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.docx']
]);

const MAX_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 15 * 1024 * 1024);

class LocalStorageAdapter {
  constructor(baseDir = null) {
    this.baseDir = baseDir || path.resolve(process.cwd(), 'uploads');
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  validateFile({ mimeType, size }) {
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new ValidationError(`Unsupported file MIME type: ${mimeType}`);
    }
    if (size > MAX_BYTES) {
      throw new ValidationError(`File exceeds maximum upload limit of ${Math.round(MAX_BYTES / (1024 * 1024))} MB`);
    }
  }

  async saveBuffer(buffer, { originalName = 'file', mimeType, folder = 'general' }) {
    this.validateFile({ mimeType, size: buffer.length });

    const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
    const targetDir = path.join(this.baseDir, safeFolder);
    fs.mkdirSync(targetDir, { recursive: true });

    const ext = ALLOWED_MIME_TYPES.get(mimeType) || path.extname(originalName) || '';
    const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    const fullPath = path.join(targetDir, filename);

    await fs.promises.writeFile(fullPath, buffer);

    return {
      key: `${safeFolder}/${filename}`,
      url: `/uploads/${safeFolder}/${filename}`,
      originalName,
      mimeType,
      size: buffer.length
    };
  }

  async deleteFile(key) {
    const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.join(this.baseDir, normalized);
    if (!fullPath.startsWith(this.baseDir)) {
      throw new ValidationError('Invalid storage key');
    }
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
      return true;
    }
    return false;
  }
}

module.exports = new LocalStorageAdapter();
