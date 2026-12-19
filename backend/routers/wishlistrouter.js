const router = require('express').Router();
const wishlistController = require('../controllers/whislistcontroller');
const { protect } = require('../middleware/logincheck');

router.use(protect);

router.get('/', wishlistController.getWishlist);
router.post('/:blogId', wishlistController.addToWishlist);
router.delete('/:id', wishlistController.removeFromWishlist);

module.exports = router;
