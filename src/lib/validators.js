'use strict';

const { ValidationError } = require('./errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validateField(key, value, rule) {
  const errors = [];

  if (value === undefined || value === null || value === '') {
    if (rule.required) {
      errors.push({ field: key, message: `${key} is required` });
    }
    return { value: rule.default !== undefined ? rule.default : value, errors };
  }

  let val = value;

  switch (rule.type) {
    case 'string': {
      if (typeof val !== 'string') {
        errors.push({ field: key, message: `${key} must be a string` });
        break;
      }
      if (rule.trim !== false) val = val.trim();
      if (rule.minLength !== undefined && val.length < rule.minLength) {
        errors.push({ field: key, message: `${key} must be at least ${rule.minLength} characters` });
      }
      if (rule.maxLength !== undefined && val.length > rule.maxLength) {
        errors.push({ field: key, message: `${key} must be at most ${rule.maxLength} characters` });
      }
      if (rule.pattern && !rule.pattern.test(val)) {
        errors.push({ field: key, message: rule.patternMessage || `${key} has an invalid format` });
      }
      if (rule.enum && !rule.enum.includes(val)) {
        errors.push({ field: key, message: `${key} must be one of: ${rule.enum.join(', ')}` });
      }
      break;
    }

    case 'email': {
      if (typeof val !== 'string' || !EMAIL_RE.test(val.trim().toLowerCase())) {
        errors.push({ field: key, message: `${key} must be a valid email address` });
      } else {
        val = val.trim().toLowerCase();
      }
      break;
    }

    case 'uuid': {
      if (typeof val !== 'string' || !UUID_RE.test(val.trim())) {
        errors.push({ field: key, message: `${key} must be a valid UUID` });
      } else {
        val = val.trim().toLowerCase();
      }
      break;
    }

    case 'slug': {
      if (typeof val !== 'string' || !SLUG_RE.test(val.trim())) {
        errors.push({ field: key, message: `${key} must be a valid URL slug` });
      } else {
        val = val.trim();
      }
      break;
    }

    case 'number':
    case 'integer': {
      const num = typeof val === 'number' ? val : Number(val);
      if (Number.isNaN(num) || !Number.isFinite(num)) {
        errors.push({ field: key, message: `${key} must be a valid number` });
        break;
      }
      if (rule.type === 'integer' && !Number.isInteger(num)) {
        errors.push({ field: key, message: `${key} must be an integer` });
        break;
      }
      if (rule.min !== undefined && num < rule.min) {
        errors.push({ field: key, message: `${key} must be >= ${rule.min}` });
      }
      if (rule.max !== undefined && num > rule.max) {
        errors.push({ field: key, message: `${key} must be <= ${rule.max}` });
      }
      val = num;
      break;
    }

    case 'boolean': {
      if (typeof val === 'boolean') break;
      if (val === 'true' || val === '1' || val === 1) val = true;
      else if (val === 'false' || val === '0' || val === 0) val = false;
      else errors.push({ field: key, message: `${key} must be a boolean` });
      break;
    }

    case 'array': {
      if (!Array.isArray(val)) {
        errors.push({ field: key, message: `${key} must be an array` });
        break;
      }
      if (rule.minItems !== undefined && val.length < rule.minItems) {
        errors.push({ field: key, message: `${key} must contain at least ${rule.minItems} items` });
      }
      if (rule.maxItems !== undefined && val.length > rule.maxItems) {
        errors.push({ field: key, message: `${key} must contain at most ${rule.maxItems} items` });
      }
      break;
    }

    case 'isoDate': {
      const d = new Date(val);
      if (Number.isNaN(d.getTime())) {
        errors.push({ field: key, message: `${key} must be a valid ISO-8601 date/time` });
      } else {
        val = d.toISOString();
      }
      break;
    }

    default:
      break;
  }

  return { value: val, errors };
}

function validateObject(input, schema, { allowUnknown = false } = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const sanitized = {};
  const allErrors = [];

  for (const [key, rule] of Object.entries(schema)) {
    const { value, errors } = validateField(key, source[key], rule);
    if (errors.length > 0) {
      allErrors.push(...errors);
    } else if (value !== undefined) {
      sanitized[key] = value;
    }
  }

  if (allowUnknown) {
    for (const key of Object.keys(source)) {
      if (!(key in schema)) {
        sanitized[key] = source[key];
      }
    }
  }

  if (allErrors.length > 0) {
    throw new ValidationError('Request validation failed', allErrors);
  }

  return sanitized;
}

function validateMiddleware({ body = null, query = null, params = null } = {}) {
  return (req, _res, next) => {
    try {
      if (params) req.params = validateObject(req.params, params);
      if (query) req.query = validateObject(req.query, query, { allowUnknown: true });
      if (body) req.body = validateObject(req.body, body);
      next();
    } catch (err) {
      next(err);
    }
  };
}

function normalizePagination(query = {}, defaults = { page: 1, limit: 20, maxLimit: 100 }) {
  const page = Math.max(1, parseInt(query.page, 10) || defaults.page);
  const rawLimit = parseInt(query.limit, 10) || defaults.limit;
  const limit = Math.min(defaults.maxLimit, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

module.exports = {
  validateField,
  validateObject,
  validateMiddleware,
  normalizePagination
};
