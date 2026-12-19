const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const BLOG_CATEGORIES = [
  'Technology',
  'Business',
  'CRM',
  'Marketing',
  'Lifestyle',
  'General',
];

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Blog title is required'],
      trim: true,
      maxlength: [120, 'Blog title cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    desc: {
      type: String,
      required: [true, 'Blog description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: BLOG_CATEGORIES,
      default: 'General',
    },
    tags: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
    coverImage: {
      type: String,
      default: '',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    readTimeMinutes: {
      type: Number,
      default: 1,
      min: 1,
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'auth',
      required: true,
    },
    createBy: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    createDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    blogId: {
      type: String,
      unique: true,
      default: uuidv4,
    },
  },
  { timestamps: true }
);

blogSchema.statics.CATEGORIES = BLOG_CATEGORIES;

module.exports = mongoose.model('blog', blogSchema);
