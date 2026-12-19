const router = require('express').Router();
const crmController = require('../controllers/crmcontroller');
const { protect } = require('../middleware/logincheck');
const { publicInquiryLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const {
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
} = require('../validators/crmSchemas');

// Public Lead Capture (no login required)
router.post(
  '/public/inquiry',
  publicInquiryLimiter,
  validate(publicInquirySchema),
  crmController.submitPublicInquiry
);

router.use(protect);

// CRM Summary Dashboard
router.get('/summary', crmController.getSummary);

// Contacts
router.get('/contacts', crmController.getContacts);
router.get('/contacts/options', crmController.getContactOptions);
router.get('/contacts/export', crmController.exportContactsCsv);
router.get('/contacts/:id', crmController.getContactById);
router.post('/contacts', validate(createContactSchema), crmController.createContact);
router.put('/contacts/:id', validate(updateContactSchema), crmController.updateContact);
router.delete('/contacts/:id', crmController.deleteContact);

// Leads & Deals Pipeline
router.get('/leads', crmController.getLeads);
router.get('/leads/options', crmController.getLeadOptions);
router.get('/leads/export', crmController.exportLeadsCsv);
router.post('/leads', validate(createLeadSchema), crmController.createLead);
router.put('/leads/:id', validate(updateLeadSchema), crmController.updateLead);
router.patch(
  '/leads/:id/stage',
  validate(updateLeadStageSchema),
  crmController.updateLeadStage
);
router.post(
  '/leads/:id/activities',
  validate(addLeadActivitySchema),
  crmController.addLeadActivity
);
router.delete('/leads/:id', crmController.deleteLead);

// Tasks & Follow-ups
router.get('/tasks', crmController.getTasks);
router.post('/tasks', validate(createTaskSchema), crmController.createTask);
router.put('/tasks/:id', validate(updateTaskSchema), crmController.updateTask);
router.patch(
  '/tasks/:id/status',
  validate(updateTaskStatusSchema),
  crmController.updateTaskStatus
);
router.delete('/tasks/:id', crmController.deleteTask);

module.exports = router;
