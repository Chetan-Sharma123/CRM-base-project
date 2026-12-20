const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../app');
const Auth = require('../models/auth');
const authController = require('../controllers/authcontroller');
const { requireAdmin } = require('../middleware/logincheck');
const { createCsrfGuard } = require('../middleware/csrfGuard');
const { sanitizeUser, generateToken, hashToken } = require('../utils/helpers');
const { createBlogSchema, updateBlogSchema, loginSchema } = require('../validators/schemas');
const {
  createContactSchema,
  updateContactSchema,
  createLeadSchema,
  updateLeadSchema,
  createTaskSchema,
  updateTaskSchema,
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

test('Partial update schemas omit unset fields instead of injecting defaults', () => {
  assert.deepEqual(updateContactSchema.parse({ name: 'OnlyName' }), { name: 'OnlyName' });
  assert.deepEqual(updateLeadSchema.parse({ title: 'OnlyTitle' }), { title: 'OnlyTitle' });
  assert.deepEqual(updateTaskSchema.parse({ title: 'OnlyTitle' }), { title: 'OnlyTitle' });
  assert.deepEqual(updateBlogSchema.parse({ title: 'OnlyTitle' }), { title: 'OnlyTitle' });
  assert.deepEqual(updateContactSchema.parse({ email: '' }), { email: '' });
  assert.deepEqual(updateLeadSchema.parse({ value: '' }), { value: 0 });
  assert.equal(updateContactSchema.safeParse({ email: 'bad-email' }).success, false);
});

test('Zod v4 custom required/type error messages are returned', () => {
  const blogErr = createBlogSchema.safeParse({});
  assert.equal(blogErr.success, false);
  assert.ok(blogErr.error.issues.some((i) => i.message === 'Blog title is required'));
  assert.ok(blogErr.error.issues.some((i) => i.message === 'Blog description is required'));

  const contactErr = createContactSchema.safeParse({});
  assert.equal(contactErr.success, false);
  assert.ok(contactErr.error.issues.some((i) => i.message === 'Contact name is required'));

  const leadValErr = createLeadSchema.safeParse({ title: 'Deal', value: 'not-a-number' });
  assert.equal(leadValErr.success, false);
  assert.ok(leadValErr.error.issues.some((i) => i.message === 'Deal value must be a number'));
});

test('CSRF guard blocks cross-site cookie mutations and allows valid origins', () => {
  const guard = createCsrfGuard(['http://localhost:5173']);

  const runGuard = (req) => {
    let passed = false;
    let caughtErr = null;
    guard(req, {}, (err) => {
      if (err) caughtErr = err;
      else passed = true;
    });
    return { passed, caughtErr };
  };

  assert.equal(runGuard({ method: 'GET', cookies: { auth_token: 'x' }, headers: { origin: 'https://evil.com' } }).passed, true);
  assert.equal(runGuard({ method: 'POST', cookies: {}, headers: { origin: 'https://evil.com' } }).passed, true);
  assert.equal(runGuard({ method: 'POST', cookies: { auth_token: 'x' }, headers: { origin: 'http://localhost:5173' } }).passed, true);
  assert.equal(runGuard({ method: 'POST', cookies: { auth_token: 'x' }, headers: { authorization: 'Bearer tok', origin: 'https://evil.com' } }).passed, true);
  assert.equal(runGuard({ method: 'POST', cookies: { auth_token: 'x' }, headers: { origin: 'https://evil.com' } }).caughtErr?.statusCode, 403);
  assert.equal(runGuard({ method: 'POST', cookies: { auth_token: 'x' }, headers: { referer: 'https://evil.com/page' } }).caughtErr?.statusCode, 403);
  assert.equal(runGuard({ method: 'POST', cookies: { auth_token: 'x' }, headers: { 'sec-fetch-site': 'cross-site' } }).caughtErr?.statusCode, 403);
});

test('Auth model separates pending and suspended statuses with pending as default', () => {
  const statusPath = Auth.schema.path('status');
  assert.deepEqual(statusPath.enumValues, ['pending', 'active', 'suspended']);
  assert.equal(statusPath.defaultValue, 'pending');
});

test('resendVerification blocks token generation for suspended and active accounts', async () => {
  const origFindOne = Auth.findOne;
  let saved = false;

  const makeMockRes = () => ({
    payload: null,
    json(body) {
      this.payload = body;
      return this;
    },
  });

  try {
    for (const status of ['suspended', 'active']) {
      saved = false;
      Auth.findOne = async () => ({
        email: 'user@example.com',
        status,
        save: async () => {
          saved = true;
        },
      });

      const res = makeMockRes();
      let nextErr = null;
      await authController.resendVerification(
        { body: { email: 'user@example.com' } },
        res,
        (err) => {
          nextErr = err;
        }
      );

      assert.equal(nextErr, null);
      assert.equal(saved, false, `must not generate token for ${status} user`);
      assert.equal(res.payload?.success, true);
      assert.equal(res.payload?.data, undefined);
    }

    saved = false;
    Auth.findOne = async () => ({
      email: 'pending@example.com',
      status: 'pending',
      save: async () => {
        saved = true;
      },
    });
    const res = makeMockRes();
    let nextErr = null;
    await authController.resendVerification(
      { body: { email: 'pending@example.com' } },
      res,
      (err) => {
        nextErr = err;
      }
    );
    assert.equal(nextErr, null);
    assert.equal(saved, true, 'must generate token for pending user');
  } finally {
    Auth.findOne = origFindOne;
  }
});

test('verifyAccount only queries pending accounts', async () => {
  const origFindOne = Auth.findOne;
  let capturedQuery = null;

  try {
    Auth.findOne = async (query) => {
      capturedQuery = query;
      return null;
    };

    let caughtErr = null;
    await authController.verifyAccount(
      { params: { token: 'sample-token' } },
      { json() {} },
      (err) => {
        caughtErr = err;
      }
    );

    assert.equal(capturedQuery?.status, 'pending');
    assert.equal(capturedQuery?.verificationToken, hashToken('sample-token'));
    assert.equal(caughtErr?.statusCode, 400);
  } finally {
    Auth.findOne = origFindOne;
  }
});

test('updateUserStatus clears verification tokens and bumps tokenVersion on suspend', async () => {
  const origFindById = Auth.findById;
  const targetId = '507f1f77bcf86cd799439011';
  const mockUser = {
    _id: targetId,
    email: 'member@example.com',
    status: 'active',
    tokenVersion: 2,
    verificationToken: 'hashed',
    verificationTokenExpires: new Date(),
    save: async () => {},
  };

  try {
    Auth.findById = async () => mockUser;
    const res = {
      payload: null,
      json(body) {
        this.payload = body;
        return this;
      },
    };
    let nextErr = null;
    await authController.updateUserStatus(
      {
        params: { id: targetId },
        body: { status: 'suspended' },
        user: { _id: { toString: () => '507f1f77bcf86cd799439012' } },
      },
      res,
      (err) => {
        nextErr = err;
      }
    );

    assert.equal(nextErr, null);
    assert.equal(mockUser.status, 'suspended');
    assert.equal(mockUser.verificationToken, undefined);
    assert.equal(mockUser.verificationTokenExpires, undefined);
    assert.equal(mockUser.tokenVersion, 3);
  } finally {
    Auth.findById = origFindById;
  }
});
