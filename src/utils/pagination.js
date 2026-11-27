'use strict';

function parsePagination(query = {}, defaults = { page: 1, limit: 25, maxLimit: 200 }) {
  const page = Math.max(1, parseInt(query.page, 10) || defaults.page);
  const rawLimit = parseInt(query.limit, 10) || defaults.limit;
  const limit = Math.min(Math.max(1, rawLimit), defaults.maxLimit);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function buildPaginatedResponse(items, total, { page, limit }) {
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}

module.exports = { parsePagination, buildPaginatedResponse };
