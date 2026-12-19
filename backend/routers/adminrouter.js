const router = require('express').Router();
const authController = require('../controllers/authcontroller');
const { protect, requireAdmin } = require('../middleware/logincheck');
const validate = require('../middleware/validate');
const { updateUserStatusSchema } = require('../validators/schemas');

router.use(protect, requireAdmin);

router.get('/dashboard', authController.adminDashboard);
router.get('/users', authController.listUsers);
router.patch(
  '/users/:id/status',
  validate(updateUserStatusSchema),
  authController.updateUserStatus
);
router.delete('/users/:id', authController.deleteUser);

module.exports = router;
