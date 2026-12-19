const mongoose = require('mongoose');

const CONTACT_SOURCES = [
  'Website',
  'Referral',
  'LinkedIn',
  'Cold Call',
  'Advertisement',
  'Other',
];

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Contact name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
    },
    source: {
      type: String,
      enum: CONTACT_SOURCES,
      default: 'Website',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'auth',
      required: true,
    },
    ownerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

contactSchema.index({ owner: 1, createdAt: -1 });
contactSchema.statics.SOURCES = CONTACT_SOURCES;

module.exports = mongoose.model('contact', contactSchema);
