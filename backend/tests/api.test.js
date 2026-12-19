const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../app');
const { requireAdmin } = require('../middleware/logincheck');
const { sanitizeUser, generateToken, hashToken } = require('../utils/helpers');
const { createBlogSchema, loginSchema } = require('../validators/schemas');
const {
  createContactSchema,
  createLeadSchema,
  createTaskSchema,
  publicInquirySchema,
} = require('../validators/crmSchemas');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns 200', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.success, true);
});

test('GET /api/docs.json returns OpenAPI specification', async () => {
  const res = await fetch(`${baseUrl}/api/docs.json`);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.openapi, '3.0.3');
  assert.ok(body.paths['/api/crm/contacts']);
  assert.ok(body.paths['/api/blogs']);
});

test('GET /api/unknown-route returns 404 JSON', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  const body = await res.json();
  assert.equal(res.status, 404);
  assert.equal(body.success, false);
});

test('Protected routes reject unauthenticated requests with 401', async () => {
  for (const endpoint of ['/api/crm/summary', '/api/blogs', '/api/admin/dashboard']) {
    const res = await fetch(`${baseUrl}${endpoint}`);
    assert.equal(res.status, 401, `${endpoint} should return 401`);
  }
});

test('POST /api/auth/login rejects invalid payload with 400', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email', pass: '' }),
  });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.equal(body.success, false);
});

test('requireAdmin blocks non-admin users and allows admin users', () => {
  let statusCode = null;
  let jsonBody = null;
  let nextCalled = false;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      jsonBody = payload;
    },
  };

  requireAdmin({ user: { role: 'user' } }, res, () => {
    nextCalled = true;
  });
  assert.equal(statusCode, 403);
  assert.equal(jsonBody.success, false);
  assert.equal(nextCalled, false);

  requireAdmin({ user: { role: 'admin' } }, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test('helpers sanitizeUser strips sensitive fields and hashes tokens deterministically', () => {
  const sanitized = sanitizeUser({
    email: 'a@b.com',
    password: 'secret',
    verificationToken: 'vtok',
    resetPasswordToken: 'rtok',
    resetPasswordExpires: new Date(),
  });
  assert.equal(sanitized.email, 'a@b.com');
  assert.equal(sanitized.password, undefined);
  assert.equal(sanitized.verificationToken, undefined);
  assert.equal(sanitized.resetPasswordToken, undefined);

  const raw = generateToken(16);
  assert.equal(raw.length, 32);
  assert.equal(hashToken(raw), hashToken(raw));
  assert.notEqual(hashToken(raw), raw);
});

test('Zod blog and CRM schemas validate and normalize inputs properly', () => {
  const blogParsed = createBlogSchema.parse({
    title: '  CRM Launch  ',
    desc: 'Detailed launch guide',
    tags: '["React","CRM","react"]',
    isFeatured: 'true',
    status: 'draft',
  });
  assert.deepEqual(blogParsed.tags, ['react', 'crm']);
  assert.equal(blogParsed.isFeatured, true);
  assert.equal(blogParsed.status, 'draft');

  const leadParsed = createLeadSchema.parse({
    title: 'Acme Deal',
    value: '25000',
    stage: 'Qualified',
  });
  assert.equal(leadParsed.value, 25000);
  assert.equal(leadParsed.stage, 'Qualified');

  assert.equal(createLeadSchema.safeParse({ title: 'Bad', value: -10 }).success, false);
  assert.equal(createContactSchema.safeParse({ name: '' }).success, false);
  assert.equal(createTaskSchema.safeParse({ title: 'Call client', type: 'Call' }).success, true);
  assert.equal(loginSchema.safeParse({ email: 'TEST@Example.COM', pass: '123456' }).data.email, 'test@example.com');

  const inquiryParsed = publicInquirySchema.parse({
    name: 'Priya Verma',
    email: 'PRIYA@Acme.com',
    subject: 'CRM Demo Request',
    estimatedBudget: '45000',
    message: 'Looking for 15 user seats',
  });
  assert.equal(inquiryParsed.email, 'priya@acme.com');
  assert.equal(inquiryParsed.estimatedBudget, 45000);
});

test('POST /api/crm/public/inquiry is publicly accessible and validates input with 400', async () => {
  const res = await fetch(`${baseUrl}/api/crm/public/inquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: '', email: 'bad-email', subject: '', message: '' }),
  });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.equal(body.success, false);
});
