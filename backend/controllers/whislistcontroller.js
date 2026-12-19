const mongoose = require('mongoose');
const blogTable = require('../models/blog');
const wishlistTable = require('../models/wishlist');
const { createHttpError } = require('../utils/helpers');

function canReadBlog(blog, user) {
  if (!blog) return false;
  if (blog.status !== 'draft') return true;
  const ownsById = blog.authorId && blog.authorId.equals(user._id);
  const ownsByEmail = blog.createBy === user.email;
  return ownsById || ownsByEmail || user.role === 'admin';
}

/**
 * Fetch all wishlisted blogs for the authenticated user.
 */
exports.getWishlist = async (req, res, next) => {
  try {
    const entries = await wishlistTable
      .find({ user: req.user._id })
      .populate('blog')
      .sort({ createdAt: -1 });

    // Filter out entries whose underlying blog was deleted or is a private draft of another user.
    const items = entries
      .filter((entry) => canReadBlog(entry.blog, req.user))
      .map((entry) => ({
        _id: entry._id,
        addedAt: entry.createdAt,
        blog: entry.blog,
      }));

    res.json({
      success: true,
      data: { items },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add a blog to the authenticated user's wishlist.
 */
exports.addToWishlist = async (req, res, next) => {
  try {
    const { blogId } = req.params;
    if (!mongoose.isValidObjectId(blogId)) {
      throw createHttpError(400, 'Invalid blog ID');
    }

    const blog = await blogTable.findById(blogId);
    if (!canReadBlog(blog, req.user)) {
      throw createHttpError(404, 'Blog not found');
    }

    const existing = await wishlistTable.findOne({
      user: req.user._id,
      blog: blogId,
    });
    if (existing) {
      throw createHttpError(409, 'Blog is already in your wishlist');
    }

    const item = await wishlistTable.create({
      user: req.user._id,
      blog: blogId,
    });

    res.status(201).json({
      success: true,
      message: 'Added to wishlist successfully.',
      data: { item },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Remove a blog from the authenticated user's wishlist (by wishlist ID or blog ID).
 */
exports.removeFromWishlist = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid ID');
    }

    const deleted = await wishlistTable.findOneAndDelete({
      user: req.user._id,
      $or: [{ _id: id }, { blog: id }],
    });

    if (!deleted) {
      throw createHttpError(404, 'Wishlist item not found');
    }

    res.json({
      success: true,
      message: 'Removed from wishlist successfully.',
    });
  } catch (error) {
    next(error);
  }
};
