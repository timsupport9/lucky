'use strict';

const http = require('http');

function checkEndpoint(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        resolve({ url, status: res.statusCode, ok: res.statusCode >= 200 && res.statusCode < 300, body });
      });
    });
    req.on('error', (err) => {
      resolve({ url, status: 0, ok: false, error: err.message });
    });
    req.setTimeout(5000, () => {
      req.destroy();
      resolve({ url, status: 0, ok: false, error: 'timeout' });
    });
  });
}

async function runSmoke(baseUrl = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000') {
  const targets = [`${baseUrl}/health`, `${baseUrl}/ready`, `${baseUrl}/api/health`];
  const results = [];
  for (const t of targets) {
    results.push(await checkEndpoint(t));
  }
  const anyHealthy = results.some((r) => r.ok);
  console.log(JSON.stringify({ ok: anyHealthy, results }, null, 2));
  if (!anyHealthy) process.exitCode = 1;
}

if (require.main === module) {
  runSmoke();
}

module.exports = { runSmoke, checkEndpoint };
