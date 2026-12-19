const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CRM & Blog Platform API',
    version: '1.0.0',
    description:
      'REST API for Authentication, User Profiles, Blog Publishing, Wishlist, Admin User Management, and CRM (Contacts, Leads Pipeline, Follow-up Tasks).',
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service health check' },
    { name: 'Auth', description: 'Authentication & account verification' },
    { name: 'Users', description: 'Authenticated user profile & password' },
    { name: 'Blogs', description: 'Blog publishing, Markdown content, & filters' },
    { name: 'Wishlist', description: 'Saved blogs wishlist' },
    { name: 'Admin', description: 'Admin dashboard & user management' },
    { name: 'CRM', description: 'Contacts, Leads/Deals Pipeline, Tasks & CSV Exports' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'auth_token',
      },
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ cookieAuth: [] }, { bearerAuth: [] }],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'API health check',
        security: [],
        responses: { 200: { description: 'API is running' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user account (multipart/form-data)',
        security: [],
        responses: {
          201: { description: 'Account created' },
          400: { description: 'Validation error' },
          409: { description: 'Email already exists' },
        },
      },
    },
    '/api/auth/verify/{token}': {
      get: {
        tags: ['Auth'],
        summary: 'Verify and activate user account',
        security: [],
        parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Account verified' }, 400: { description: 'Invalid token' } },
      },
    },
    '/api/auth/resend-verification': {
      post: {
        tags: ['Auth'],
        summary: 'Resend account verification email',
        security: [],
        responses: { 200: { description: 'Verification link sent' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login and issue httpOnly JWT cookie',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'pass'],
                properties: {
                  email: { type: 'string', example: 'testuser@example.com' },
                  pass: { type: 'string', example: 'Test@123' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Login successful' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Clear httpOnly auth cookie',
        responses: { 200: { description: 'Logged out' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get currently authenticated user',
        responses: { 200: { description: 'Current user returned' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/api/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Send password reset email',
        security: [],
        responses: { 200: { description: 'Reset token issued' } },
      },
    },
    '/api/auth/reset-password/{token}': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password using reset token',
        security: [],
        parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Password updated' } },
      },
    },
    '/api/users/profile': {
      get: {
        tags: ['Users'],
        summary: 'Get authenticated user profile',
        responses: { 200: { description: 'User profile' } },
      },
      put: {
        tags: ['Users'],
        summary: 'Update user profile & avatar (multipart/form-data)',
        responses: { 200: { description: 'Profile updated' } },
      },
    },
    '/api/users/change-password': {
      put: {
        tags: ['Users'],
        summary: 'Change current password',
        responses: { 200: { description: 'Password changed' } },
      },
    },
    '/api/blogs': {
      get: {
        tags: ['Blogs'],
        summary: 'List published blogs with search, category, tag, sort, and pagination',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 6 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'tag', in: 'query', schema: { type: 'string' } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest'] } },
        ],
        responses: { 200: { description: 'Paginated published blogs' } },
      },
      post: {
        tags: ['Blogs'],
        summary: 'Create a blog post (multipart/form-data or JSON)',
        responses: { 201: { description: 'Blog created' } },
      },
    },
    '/api/blogs/my': {
      get: {
        tags: ['Blogs'],
        summary: 'List authenticated user blogs (drafts & published) with pagination',
        responses: { 200: { description: 'User blogs' } },
      },
    },
    '/api/blogs/{id}': {
      get: {
        tags: ['Blogs'],
        summary: 'Get blog by MongoDB ID or SEO slug',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Blog detail' }, 404: { description: 'Not found' } },
      },
      put: {
        tags: ['Blogs'],
        summary: 'Update blog post (owner or admin)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Blog updated' } },
      },
      delete: {
        tags: ['Blogs'],
        summary: 'Delete blog post (owner or admin)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Blog deleted' } },
      },
    },
    '/api/wishlist': {
      get: {
        tags: ['Wishlist'],
        summary: 'Get authenticated user wishlist',
        responses: { 200: { description: 'Wishlist items' } },
      },
    },
    '/api/wishlist/{blogId}': {
      post: {
        tags: ['Wishlist'],
        summary: 'Add blog to wishlist',
        parameters: [{ name: 'blogId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 201: { description: 'Added' } },
      },
    },
    '/api/wishlist/{id}': {
      delete: {
        tags: ['Wishlist'],
        summary: 'Remove blog from wishlist',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Removed' } },
      },
    },
    '/api/admin/dashboard': {
      get: {
        tags: ['Admin'],
        summary: 'Get user metrics (admin only)',
        responses: { 200: { description: 'Metrics returned' }, 403: { description: 'Forbidden' } },
      },
    },
    '/api/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'List all users (admin only)',
        responses: { 200: { description: 'Users list' }, 403: { description: 'Forbidden' } },
      },
    },
    '/api/admin/users/{id}/status': {
      patch: {
        tags: ['Admin'],
        summary: 'Toggle user active/suspended status (admin only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Status updated' } },
      },
    },
    '/api/admin/users/{id}': {
      delete: {
        tags: ['Admin'],
        summary: 'Delete user account (admin only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'User deleted' } },
      },
    },
    '/api/crm/summary': {
      get: {
        tags: ['CRM'],
        summary: 'Get CRM KPIs, pipeline stage summary, and upcoming tasks',
        responses: { 200: { description: 'CRM summary' } },
      },
    },
    '/api/crm/public/inquiry': {
      post: {
        tags: ['CRM'],
        summary: 'Public lead capture inquiry (no auth required)',
        security: [],
        responses: { 201: { description: 'Inquiry captured as Contact & New Lead' }, 400: { description: 'Validation error' } },
      },
    },
    '/api/crm/contacts': {
      get: { tags: ['CRM'], summary: 'List paginated contacts', responses: { 200: { description: 'Contacts list' } } },
      post: { tags: ['CRM'], summary: 'Create contact', responses: { 201: { description: 'Contact created' } } },
    },
    '/api/crm/contacts/export': {
      get: { tags: ['CRM'], summary: 'Export contacts as CSV', responses: { 200: { description: 'CSV file' } } },
    },
    '/api/crm/contacts/{id}': {
      get: {
        tags: ['CRM'],
        summary: 'Get Contact 360° view with linked deals & tasks',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Contact 360 detail' } },
      },
      put: {
        tags: ['CRM'],
        summary: 'Update contact',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Updated' } },
      },
      delete: {
        tags: ['CRM'],
        summary: 'Delete contact',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Deleted' } },
      },
    },
    '/api/crm/leads': {
      get: { tags: ['CRM'], summary: 'List leads & deals pipeline', responses: { 200: { description: 'Leads list' } } },
      post: { tags: ['CRM'], summary: 'Create lead/deal', responses: { 201: { description: 'Lead created' } } },
    },
    '/api/crm/leads/export': {
      get: { tags: ['CRM'], summary: 'Export leads as CSV', responses: { 200: { description: 'CSV file' } } },
    },
    '/api/crm/leads/{id}/stage': {
      patch: {
        tags: ['CRM'],
        summary: 'Move lead to another pipeline stage',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Stage updated' } },
      },
    },
    '/api/crm/leads/{id}/activities': {
      post: {
        tags: ['CRM'],
        summary: 'Log call, meeting, email, or note on lead timeline',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 201: { description: 'Activity logged' } },
      },
    },
    '/api/crm/tasks': {
      get: { tags: ['CRM'], summary: 'List paginated follow-up tasks', responses: { 200: { description: 'Tasks list' } } },
      post: { tags: ['CRM'], summary: 'Create follow-up task', responses: { 201: { description: 'Task created' } } },
    },
    '/api/crm/tasks/{id}/status': {
      patch: {
        tags: ['CRM'],
        summary: 'Update task status',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Task status updated' } },
      },
    },
  },
};

module.exports = openapiSpec;
