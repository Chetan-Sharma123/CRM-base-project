const router = require('express').Router();
const blogController = require('../controllers/blogcontroller');
const { protect } = require('../middleware/logincheck');
const upload = require('../middleware/multer');
const validate = require('../middleware/validate');
const { createBlogSchema, updateBlogSchema } = require('../validators/schemas');

router.use(protect);

router.get('/', blogController.getBlogs);
router.get('/my', blogController.getMyBlogs);
router.get('/:id', blogController.getBlogById);
router.post(
  '/',
  upload.single('coverImage'),
  upload.verifyUploadedImage,
  validate(createBlogSchema),
  blogController.createBlog
);
router.put(
  '/:id',
  upload.single('coverImage'),
  upload.verifyUploadedImage,
  validate(updateBlogSchema),
  blogController.updateBlog
);
router.delete('/:id', blogController.deleteBlog);

module.exports = router;
