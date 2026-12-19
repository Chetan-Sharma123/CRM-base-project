const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'auth',
      required: true,
    },
    blog: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'blog',
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent the same user from wishlisting the same blog twice.
wishlistSchema.index({ user: 1, blog: 1 }, { unique: true });

module.exports = mongoose.model('wishlist', wishlistSchema);
