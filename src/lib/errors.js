'use strict';

class AppError extends Error {
  constructor(message, { statusCode = 500, code = 'INTERNAL_ERROR', details = null, isOperational = true } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON(requestId = null) {
    const payload = {
      error: {
        code: this.code,
        message: this.message
      }
    };
    if (this.details !== null && this.details !== undefined) {
      payload.error.details = this.details;
    }
    if (requestId) {
      payload.error.requestId = requestId;
    }
    return payload;
  }
}

class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = null) {
    super(message, { statusCode: 400, code: 'VALIDATION_ERROR', details });
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication required', details = null) {
    super(message, { statusCode: 401, code: 'AUTHENTICATION_ERROR', details });
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Access denied', details = null) {
    super(message, { statusCode: 403, code: 'FORBIDDEN', details });
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found', details = null) {
    super(message, { statusCode: 404, code: 'NOT_FOUND', details });
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict', details = null) {
    super(message, { statusCode: 409, code: 'CONFLICT', details });
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests, please try again later', retryAfterSeconds = 60) {
    super(message, {
      statusCode: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      details: { retryAfterSeconds }
    });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporarily unavailable', retryAfterSeconds = 15) {
    super(message, {
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      details: { retryAfterSeconds }
    });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function errorHandler(err, req, res, _next) {
  const requestId = (req && req.requestId) || (req && req.headers && req.headers['x-request-id']) || null;

  if (err instanceof AppError) {
    if (err.retryAfterSeconds) {
      res.setHeader('Retry-After', String(err.retryAfterSeconds));
    }
    return res.status(err.statusCode).json(err.toJSON(requestId));
  }

  // Handle JSON body parser syntax errors
  if (err && err.type === 'entity.parse.failed') {
    const ve = new ValidationError('Malformed JSON request body');
    return res.status(400).json(ve.toJSON(requestId));
  }

  console.error('[UnhandledError]', {
    requestId,
    path: req ? req.originalUrl : '',
    method: req ? req.method : '',
    message: err && err.message ? err.message : String(err),
    stack: err && err.stack ? err.stack : ''
  });

  const isProd = process.env.NODE_ENV === 'production';
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: isProd ? 'An unexpected internal error occurred' : (err && err.message) || 'Internal error',
      ...(requestId ? { requestId } : {})
    }
  });
}

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ServiceUnavailableError,
  errorHandler
};
