#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function validateIntegrations(rootDir = process.cwd(), env = process.env) {
  const dir = path.join(rootDir, 'src', 'integrations');
  const errors = [];
  if (!fs.existsSync(dir)) {
    return { ok: false, errors: [`Missing integrations folder: ${dir}`] };
  }
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
  if (env.MPESA_ENABLED === 'true' && (!env.MPESA_CONSUMER_KEY || !env.MPESA_CONSUMER_SECRET)) {
    errors.push('MPESA_ENABLED=true requires MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET');
  }
  if (env.STRIPE_ENABLED === 'true' && !env.STRIPE_SECRET_KEY) {
    errors.push('STRIPE_ENABLED=true requires STRIPE_SECRET_KEY');
  }
  return { ok: errors.length === 0, integrationModules: files.length, errors };
}

if (require.main === module) {
  const res = validateIntegrations();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { validateIntegrations };
