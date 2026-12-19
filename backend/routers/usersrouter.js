const router = require('express').Router();
const authController = require('../controllers/authcontroller');
const { protect } = require('../middleware/logincheck');
const upload = require('../middleware/multer');
const validate = require('../middleware/validate');
const { changePasswordSchema, updateProfileSchema } = require('../validators/schemas');

router.use(protect);

router.get('/profile', authController.getProfile);
router.put(
  '/profile',
  upload.single('img'),
  upload.verifyUploadedImage,
  validate(updateProfileSchema),
  authController.updateProfile
);
router.put(
  '/change-password',
  validate(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
