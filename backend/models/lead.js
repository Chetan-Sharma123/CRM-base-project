const mongoose = require('mongoose');

const LEAD_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Won',
  'Lost',
];

const activityEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Note', 'Call', 'Meeting', 'Email', 'Stage Change'],
      default: 'Note',
    },
    note: {
      type: String,
      required: true,
      trim: true,
    },
    by: {
      type: String,
      required: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const leadSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Lead title is required'],
      trim: true,
      maxlength: [140, 'Lead title cannot exceed 140 characters'],
    },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'contact',
      default: null,
    },
    contactName: {
      type: String,
      trim: true,
      default: '',
    },
    company: {
      type: String,
      trim: true,
      default: '',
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
    value: {
      type: Number,
      default: 0,
      min: [0, 'Deal value cannot be negative'],
    },
    stage: {
      type: String,
      enum: LEAD_STAGES,
      default: 'New',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    expectedCloseDate: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    activities: {
      type: [activityEntrySchema],
      default: [],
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

leadSchema.index({ owner: 1, stage: 1, createdAt: -1 });
leadSchema.statics.STAGES = LEAD_STAGES;

module.exports = mongoose.model('lead', leadSchema);
