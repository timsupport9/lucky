'use strict';

const assert = require('assert');
const { validateObject, normalizePagination } = require('../../src/lib/validators');
const { ValidationError } = require('../../src/lib/errors');

function runTests() {
  // Valid payload passes & trims
  const clean = validateObject(
    { name: '  Jane Doe  ', email: 'JANE@EXAMPLE.COM', age: '28' },
    {
      name: { type: 'string', required: true, minLength: 2 },
      email: { type: 'email', required: true },
      age: { type: 'integer', min: 18, max: 120 }
    }
  );
  assert.strictEqual(clean.name, 'Jane Doe');
  assert.strictEqual(clean.email, 'jane@example.com');
  assert.strictEqual(clean.age, 28);

  // Invalid payload throws ValidationError
  assert.throws(
    () =>
      validateObject(
        { email: 'not-an-email' },
        {
          name: { type: 'string', required: true },
          email: { type: 'email', required: true }
        }
      ),
    (err) => err instanceof ValidationError && err.statusCode === 400
  );

  // Pagination bounds
  const p = normalizePagination({ page: '-3', limit: '999' }, { page: 1, limit: 20, maxLimit: 50 });
  assert.strictEqual(p.page, 1);
  assert.strictEqual(p.limit, 50);
  assert.strictEqual(p.offset, 0);

  console.log('PASS: validators.test.js');
}

runTests();
