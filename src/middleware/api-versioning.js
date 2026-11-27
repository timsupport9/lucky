'use strict';

function apiVersioningMiddleware({ apiVersion = '2.65.0', sunsetHeaders = {} } = {}) {
  return function versionHeaders(req, res, next) {
    res.setHeader('X-API-Version', apiVersion);

    const reqPath = req.path || '';
    for (const [prefix, sunsetDate] of Object.entries(sunsetHeaders || {})) {
      if (reqPath.startsWith(prefix)) {
        res.setHeader('Deprecation', 'true');
        if (sunsetDate) {
          res.setHeader('Sunset', String(sunsetDate));
        }
        break;
      }
    }

    next();
  };
}

module.exports = { apiVersioningMiddleware };
