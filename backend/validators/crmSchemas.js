const { z } = require('zod');

const CONTACT_SOURCES = [
  'Website',
  'Referral',
  'LinkedIn',
  'Cold Call',
  'Advertisement',
  'Other',
];

const LEAD_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Won',
  'Lost',
];

const TASK_TYPES = ['Call', 'Meeting', 'Email', 'Follow-up', 'Demo'];
const TASK_STATUSES = ['pending', 'in_progress', 'completed'];
const PRIORITIES = ['low', 'medium', 'high'];

const optionalEmail = z
  .string()
  .trim()
  .transform((val) => val.toLowerCase())
  .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: 'Please provide a valid email address',
  })
  .optional()
  .default('');

const createContactSchema = z.object({
  name: z
    .string({ required_error: 'Contact name is required' })
    .trim()
    .min(1, 'Contact name is required')
    .max(100, 'Name cannot exceed 100 characters'),
  email: optionalEmail,
  phone: z.string().trim().max(30).optional().default(''),
  company: z.string().trim().max(100).optional().default(''),
  jobTitle: z.string().trim().max(100).optional().default(''),
  source: z.enum(CONTACT_SOURCES).optional().default('Website'),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  notes: z.string().trim().max(2000).optional().default(''),
});

const updateContactSchema = createContactSchema.partial();

const dealValueField = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? 0 : Number(val)),
  z
    .number({ invalid_type_error: 'Deal value must be a number' })
    .min(0, 'Deal value cannot be negative')
);

const createLeadSchema = z.object({
  title: z
    .string({ required_error: 'Lead title is required' })
    .trim()
    .min(1, 'Lead title is required')
    .max(140, 'Lead title cannot exceed 140 characters'),
  contact: z.string().trim().nullable().optional(),
  contactName: z.string().trim().max(100).optional().default(''),
  company: z.string().trim().max(100).optional().default(''),
  email: optionalEmail,
  phone: z.string().trim().max(30).optional().default(''),
  value: dealValueField.optional().default(0),
  stage: z.enum(LEAD_STAGES).optional().default('New'),
  priority: z.enum(PRIORITIES).optional().default('medium'),
  expectedCloseDate: z.string().trim().optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
});

const updateLeadSchema = createLeadSchema.partial();

const updateLeadStageSchema = z.object({
  stage: z.enum(LEAD_STAGES, { required_error: 'Valid lead stage is required' }),
});

const addLeadActivitySchema = z.object({
  type: z.enum(['Note', 'Call', 'Meeting', 'Email']).optional().default('Note'),
  note: z
    .string({ required_error: 'Activity note is required' })
    .trim()
    .min(1, 'Activity note is required')
    .max(1000),
});

const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(1, 'Task title is required')
    .max(140, 'Task title cannot exceed 140 characters'),
  description: z.string().trim().max(2000).optional().default(''),
  type: z.enum(TASK_TYPES).optional().default('Follow-up'),
  status: z.enum(TASK_STATUSES).optional().default('pending'),
  priority: z.enum(PRIORITIES).optional().default('medium'),
  dueDate: z.string().trim().optional().default(''),
  relatedContact: z.string().trim().nullable().optional(),
  relatedLead: z.string().trim().nullable().optional(),
});

const updateTaskSchema = createTaskSchema.partial();

const updateTaskStatusSchema = z.object({
  status: z.enum(TASK_STATUSES, { required_error: 'Valid task status is required' }),
});

const publicInquirySchema = z.object({
  name: z
    .string({ required_error: 'Your name is required' })
    .trim()
    .min(1, 'Your name is required')
    .max(100, 'Name cannot exceed 100 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .min(1, 'Email is required')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phone: z.string().trim().max(30).optional().default(''),
  company: z.string().trim().max(100).optional().default(''),
  subject: z
    .string({ required_error: 'Subject is required' })
    .trim()
    .min(1, 'Subject is required')
    .max(140, 'Subject cannot exceed 140 characters'),
  estimatedBudget: dealValueField.optional().default(0),
  source: z.enum(CONTACT_SOURCES).optional().default('Website'),
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message is required')
    .max(2000, 'Message cannot exceed 2000 characters'),
});

module.exports = {
  createContactSchema,
  updateContactSchema,
  createLeadSchema,
  updateLeadSchema,
  updateLeadStageSchema,
  addLeadActivitySchema,
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  publicInquirySchema,
};
