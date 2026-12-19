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

const emailValidator = z
  .string({ error: 'Email must be a string' })
  .trim()
  .transform((val) => val.toLowerCase())
  .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    error: 'Please provide a valid email address',
  });

const optionalEmailCreate = emailValidator.optional().default('');
const optionalEmailUpdate = emailValidator.optional();

const contactBaseUpdateSchema = z.object({
  name: z
    .string({ error: 'Contact name is required' })
    .trim()
    .min(1, 'Contact name is required')
    .max(100, 'Name cannot exceed 100 characters')
    .optional(),
  email: optionalEmailUpdate,
  phone: z.string().trim().max(30).optional(),
  company: z.string().trim().max(100).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  source: z.enum(CONTACT_SOURCES).optional(),
  status: z.enum(['active', 'inactive']).optional(),
  notes: z.string().trim().max(2000).optional(),
});

const createContactSchema = z.object({
  name: z
    .string({ error: 'Contact name is required' })
    .trim()
    .min(1, 'Contact name is required')
    .max(100, 'Name cannot exceed 100 characters'),
  email: optionalEmailCreate,
  phone: z.string().trim().max(30).optional().default(''),
  company: z.string().trim().max(100).optional().default(''),
  jobTitle: z.string().trim().max(100).optional().default(''),
  source: z.enum(CONTACT_SOURCES).optional().default('Website'),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  notes: z.string().trim().max(2000).optional().default(''),
});

const updateContactSchema = contactBaseUpdateSchema;

const dealValueField = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? 0 : Number(val)),
  z
    .number({ error: 'Deal value must be a number' })
    .min(0, 'Deal value cannot be negative')
);

const optionalDealValueField = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (val === '' || val === null) return 0;
    return Number(val);
  },
  z
    .number({ error: 'Deal value must be a number' })
    .min(0, 'Deal value cannot be negative')
    .optional()
);

const createLeadSchema = z.object({
  title: z
    .string({ error: 'Lead title is required' })
    .trim()
    .min(1, 'Lead title is required')
    .max(140, 'Lead title cannot exceed 140 characters'),
  contact: z.string().trim().nullable().optional(),
  contactName: z.string().trim().max(100).optional().default(''),
  company: z.string().trim().max(100).optional().default(''),
  email: optionalEmailCreate,
  phone: z.string().trim().max(30).optional().default(''),
  value: dealValueField.optional().default(0),
  stage: z.enum(LEAD_STAGES).optional().default('New'),
  priority: z.enum(PRIORITIES).optional().default('medium'),
  expectedCloseDate: z.string().trim().optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
});

const updateLeadSchema = z.object({
  title: z
    .string({ error: 'Lead title is required' })
    .trim()
    .min(1, 'Lead title is required')
    .max(140, 'Lead title cannot exceed 140 characters')
    .optional(),
  contact: z.string().trim().nullable().optional(),
  contactName: z.string().trim().max(100).optional(),
  company: z.string().trim().max(100).optional(),
  email: optionalEmailUpdate,
  phone: z.string().trim().max(30).optional(),
  value: optionalDealValueField,
  stage: z.enum(LEAD_STAGES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  expectedCloseDate: z.string().trim().optional(),
  notes: z.string().trim().max(2000).optional(),
});

const updateLeadStageSchema = z.object({
  stage: z.enum(LEAD_STAGES, { error: 'Valid lead stage is required' }),
});

const addLeadActivitySchema = z.object({
  type: z.enum(['Note', 'Call', 'Meeting', 'Email']).optional().default('Note'),
  note: z
    .string({ error: 'Activity note is required' })
    .trim()
    .min(1, 'Activity note is required')
    .max(1000),
});

const createTaskSchema = z.object({
  title: z
    .string({ error: 'Task title is required' })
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

const updateTaskSchema = z.object({
  title: z
    .string({ error: 'Task title is required' })
    .trim()
    .min(1, 'Task title is required')
    .max(140, 'Task title cannot exceed 140 characters')
    .optional(),
  description: z.string().trim().max(2000).optional(),
  type: z.enum(TASK_TYPES).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  dueDate: z.string().trim().optional(),
  relatedContact: z.string().trim().nullable().optional(),
  relatedLead: z.string().trim().nullable().optional(),
});

const updateTaskStatusSchema = z.object({
  status: z.enum(TASK_STATUSES, { error: 'Valid task status is required' }),
});

const publicInquirySchema = z.object({
  name: z
    .string({ error: 'Your name is required' })
    .trim()
    .min(1, 'Your name is required')
    .max(100, 'Name cannot exceed 100 characters'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .min(1, 'Email is required')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phone: z.string().trim().max(30).optional().default(''),
  company: z.string().trim().max(100).optional().default(''),
  subject: z
    .string({ error: 'Subject is required' })
    .trim()
    .min(1, 'Subject is required')
    .max(140, 'Subject cannot exceed 140 characters'),
  estimatedBudget: dealValueField.optional().default(0),
  source: z.enum(CONTACT_SOURCES).optional().default('Website'),
  message: z
    .string({ error: 'Message is required' })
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
