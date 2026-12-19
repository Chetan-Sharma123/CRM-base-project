const { z } = require('zod');

const BLOG_CATEGORIES = [
  'Technology',
  'Business',
  'CRM',
  'Marketing',
  'Lifestyle',
  'General',
];

const emailField = z
  .string({ required_error: 'Email is required' })
  .trim()
  .min(1, 'Email is required')
  .email('Please provide a valid email address')
  .transform((val) => val.toLowerCase());

const passwordField = (label = 'Password') =>
  z
    .string({ required_error: `${label} is required` })
    .min(1, `${label} is required`)
    .min(6, `${label} must be at least 6 characters`);

const registerSchema = z.object({
  fname: z.string({ required_error: 'First name is required' }).trim().min(1, 'First name is required'),
  lname: z.string({ required_error: 'Last name is required' }).trim().min(1, 'Last name is required'),
  email: emailField,
  pass: passwordField('Password'),
  dob: z.string({ required_error: 'Date of birth is required' }).trim().min(1, 'Date of birth is required'),
  gen: z
    .string({ required_error: 'Gender is required' })
    .trim()
    .toLowerCase()
    .refine((val) => ['male', 'female', 'other'].includes(val), {
      message: 'Gender must be male, female, or other',
    }),
});

const loginSchema = z.object({
  email: emailField,
  pass: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

const emailOnlySchema = z.object({
  email: emailField,
});

const resetPasswordSchema = z
  .object({
    pass: passwordField('New password'),
    confirmpass: z
      .string({ required_error: 'Confirm password is required' })
      .min(1, 'Confirm password is required'),
  })
  .refine((data) => data.pass === data.confirmpass, {
    message: 'Passwords do not match',
    path: ['confirmpass'],
  });

const changePasswordSchema = z
  .object({
    cpass: z
      .string({ required_error: 'Current password is required' })
      .min(1, 'Current password is required'),
    npass: passwordField('New password'),
    confirmpass: z
      .string({ required_error: 'Confirm password is required' })
      .min(1, 'Confirm password is required'),
  })
  .refine((data) => data.npass === data.confirmpass, {
    message: 'New password and confirmation password do not match',
    path: ['confirmpass'],
  });

const updateProfileSchema = z.object({
  fname: z.string().trim().min(1, 'First name cannot be empty').optional(),
  lname: z.string().trim().min(1, 'Last name cannot be empty').optional(),
  dob: z.string().trim().min(1, 'Date of birth cannot be empty').optional(),
  gen: z
    .string()
    .trim()
    .toLowerCase()
    .refine((val) => ['male', 'female', 'other'].includes(val), {
      message: 'Gender must be male, female, or other',
    })
    .optional(),
});

function parseBooleanInput(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const normalized = val.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return val;
}

function parseTagsInput(val) {
  if (val === undefined || val === null || val === '') return [];
  let list = [];
  if (Array.isArray(val)) {
    list = val;
  } else if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        list = Array.isArray(parsed) ? parsed : [trimmed];
      } catch {
        list = trimmed.split(',');
      }
    } else {
      list = trimmed.split(',');
    }
  }
  const unique = new Set(
    list
      .map((item) => String(item).trim().toLowerCase())
      .filter(Boolean)
  );
  return Array.from(unique).slice(0, 10);
}

const createBlogSchema = z.object({
  title: z
    .string({ required_error: 'Blog title is required' })
    .trim()
    .min(1, 'Blog title is required')
    .max(120, 'Blog title cannot exceed 120 characters'),
  desc: z
    .string({ required_error: 'Blog description is required' })
    .trim()
    .min(1, 'Blog description is required'),
  slug: z.string().trim().max(140, 'Slug cannot exceed 140 characters').optional(),
  category: z.enum(BLOG_CATEGORIES).optional().default('General'),
  tags: z.preprocess(parseTagsInput, z.array(z.string().max(30))).optional().default([]),
  status: z.enum(['draft', 'published']).optional().default('published'),
  isFeatured: z.preprocess(parseBooleanInput, z.boolean()).optional().default(false),
});

const updateBlogSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Blog title cannot be empty')
    .max(120, 'Blog title cannot exceed 120 characters')
    .optional(),
  desc: z.string().trim().min(1, 'Blog description cannot be empty').optional(),
  slug: z.string().trim().max(140, 'Slug cannot exceed 140 characters').optional(),
  category: z.enum(BLOG_CATEGORIES).optional(),
  tags: z.preprocess(parseTagsInput, z.array(z.string().max(30))).optional(),
  status: z.enum(['draft', 'published']).optional(),
  isFeatured: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  removeCoverImage: z.preprocess(parseBooleanInput, z.boolean()).optional(),
});

const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'suspended']).optional(),
});

module.exports = {
  BLOG_CATEGORIES,
  registerSchema,
  loginSchema,
  emailOnlySchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
  createBlogSchema,
  updateBlogSchema,
  updateUserStatusSchema,
};
