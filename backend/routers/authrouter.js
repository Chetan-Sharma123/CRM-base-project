const router = require('express').Router();
const authController = require('../controllers/authcontroller');
const { protect } = require('../middleware/logincheck');
const upload = require('../middleware/multer');
const { authLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const {
  registerSchema,
  loginSchema,
  emailOnlySchema,
  resetPasswordSchema,
} = require('../validators/schemas');

router.post(
  '/register',
  authLimiter,
  upload.single('img'),
  upload.verifyUploadedImage,
  validate(registerSchema),
  authController.register
);
router.post(
  '/resend-verification',
  authLimiter,
  validate(emailOnlySchema),
  authController.resendVerification
);
router.get('/verify/:token', authController.verifyAccount);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.get('/me', protect, authController.getMe);
router.post(
  '/forgot-password',
  authLimiter,
  validate(emailOnlySchema),
  authController.forgotPassword
);
router.post(
  '/reset-password/:token',
  authLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

module.exports = router;
