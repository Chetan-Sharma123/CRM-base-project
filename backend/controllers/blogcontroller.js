const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const blogTable = require('../models/blog');
const wishlistTable = require('../models/wishlist');
const { createHttpError } = require('../utils/helpers');

function isOwnerOrAdmin(blog, user) {
  const ownsById = blog.authorId && blog.authorId.equals(user._id);
  const ownsByEmail = blog.createBy === user.email;
  return ownsById || ownsByEmail || user.role === 'admin';
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function slugify(value) {
  return (value || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function generateUniqueSlug(rawInput, excludeId = null) {
  const base = slugify(rawInput) || `blog-${Date.now()}`;
  let candidate = base;
  let counter = 2;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const exists = await blogTable.exists(query);
    if (!exists) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

function calculateReadTime(text) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function removeUploadedCover(filename) {
  if (!filename) return;
  const target = path.join(__dirname, '..', 'public', 'uploads', path.basename(filename));
  fs.unlink(target, () => {});
}

function buildPaginationMeta(page, limit, totalCount) {
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  return {
    page,
    limit,
    totalCount,
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };
}

/**
 * List paginated published blogs for the feed with search, category, tag, and sort.
 */
exports.getBlogs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 6));
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim();
    const tag = (req.query.tag || '').trim().toLowerCase();
    const sortOrder = req.query.sort === 'oldest' ? 1 : -1;

    const conditions = [
      { $or: [{ status: 'published' }, { status: { $exists: false } }] },
    ];

    if (category && category !== 'all') {
      conditions.push({ category });
    }

    if (tag) {
      conditions.push({ tags: tag });
    }

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      conditions.push({
        $or: [
          { title: pattern },
          { desc: pattern },
          { createBy: pattern },
          { tags: pattern },
        ],
      });
    }

    const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const [totalCount, blogs] = await Promise.all([
      blogTable.countDocuments(filter),
      blogTable
        .find(filter)
        .sort({ isFeatured: -1, createDate: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({
      success: true,
      data: {
        blogs,
        pagination: buildPaginationMeta(page, limit, totalCount),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List paginated blogs created by the currently authenticated user.
 */
exports.getMyBlogs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 5));
    const search = (req.query.search || '').trim();
    const status = (req.query.status || 'all').trim();
    const category = (req.query.category || 'all').trim();

    const conditions = [
      { $or: [{ authorId: req.user._id }, { createBy: req.user.email }] },
    ];

    if (status === 'draft' || status === 'published') {
      conditions.push({ status });
    }

    if (category && category !== 'all') {
      conditions.push({ category });
    }

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      conditions.push({
        $or: [{ title: pattern }, { desc: pattern }, { tags: pattern }],
      });
    }

    const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const [totalCount, blogs] = await Promise.all([
      blogTable.countDocuments(filter),
      blogTable
        .find(filter)
        .sort({ isFeatured: -1, createDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({
      success: true,
      data: {
        blogs,
        pagination: buildPaginationMeta(page, limit, totalCount),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a single blog by MongoDB ID or SEO slug.
 */
exports.getBlogById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const blog = mongoose.isValidObjectId(id)
      ? await blogTable.findById(id)
      : await blogTable.findOne({ slug: id.toLowerCase() });

    if (!blog) {
      throw createHttpError(404, 'Blog not found');
    }

    if (blog.status === 'draft' && !isOwnerOrAdmin(blog, req.user)) {
      throw createHttpError(404, 'Blog not found');
    }

    res.json({
      success: true,
      data: { blog },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new blog post owned by the authenticated user.
 */
exports.createBlog = async (req, res, next) => {
  try {
    const { title, desc, slug, category, tags, status, isFeatured } = req.body;
    const uniqueSlug = await generateUniqueSlug(slug || title);

    const blog = await blogTable.create({
      title,
      slug: uniqueSlug,
      desc,
      category,
      tags,
      status,
      isFeatured,
      coverImage: req.file?.filename || '',
      readTimeMinutes: calculateReadTime(desc),
      authorId: req.user._id,
      createBy: req.user.email,
    });

    res.status(201).json({
      success: true,
      message:
        status === 'draft'
          ? 'Blog saved as draft.'
          : 'Blog published successfully.',
      data: { blog },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing blog post (owner or admin only).
 */
exports.updateBlog = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      desc,
      slug,
      category,
      tags,
      status,
      isFeatured,
      removeCoverImage,
    } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid blog ID');
    }

    const blog = await blogTable.findById(id);
    if (!blog) {
      throw createHttpError(404, 'Blog not found');
    }

    if (!isOwnerOrAdmin(blog, req.user)) {
      throw createHttpError(403, 'You are not authorized to update this blog');
    }

    if (title !== undefined) blog.title = title;
    if (desc !== undefined) {
      blog.desc = desc;
      blog.readTimeMinutes = calculateReadTime(desc);
    }
    if (slug !== undefined && slug.trim()) {
      blog.slug = await generateUniqueSlug(slug, blog._id);
    } else if (!blog.slug && blog.title) {
      blog.slug = await generateUniqueSlug(blog.title, blog._id);
    }
    if (category !== undefined) blog.category = category;
    if (tags !== undefined) blog.tags = tags;
    if (status !== undefined) blog.status = status;
    if (isFeatured !== undefined) blog.isFeatured = isFeatured;

    const previousCover = blog.coverImage;
    if (req.file) {
      blog.coverImage = req.file.filename;
      if (previousCover && previousCover !== req.file.filename) {
        removeUploadedCover(previousCover);
      }
    } else if (removeCoverImage) {
      blog.coverImage = '';
      removeUploadedCover(previousCover);
    }

    await blog.save();

    res.json({
      success: true,
      message: 'Blog updated successfully.',
      data: { blog },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a blog post and clean up related wishlist entries and cover image (owner or admin only).
 */
exports.deleteBlog = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid blog ID');
    }

    const blog = await blogTable.findById(id);
    if (!blog) {
      throw createHttpError(404, 'Blog not found');
    }

    if (!isOwnerOrAdmin(blog, req.user)) {
      throw createHttpError(403, 'You are not authorized to delete this blog');
    }

    await Promise.all([
      blogTable.findByIdAndDelete(id),
      wishlistTable.deleteMany({ blog: id }),
    ]);

    removeUploadedCover(blog.coverImage);

    res.json({
      success: true,
      message: 'Blog deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
