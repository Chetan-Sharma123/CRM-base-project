const mongoose = require('mongoose');

const TASK_TYPES = ['Call', 'Meeting', 'Email', 'Follow-up', 'Demo'];
const TASK_STATUSES = ['pending', 'in_progress', 'completed'];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [140, 'Task title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    type: {
      type: String,
      enum: TASK_TYPES,
      default: 'Follow-up',
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'pending',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    dueDate: {
      type: String,
      default: '',
    },
    relatedContact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'contact',
      default: null,
    },
    relatedLead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'lead',
      default: null,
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

taskSchema.index({ owner: 1, status: 1, dueDate: 1 });
taskSchema.statics.TYPES = TASK_TYPES;
taskSchema.statics.STATUSES = TASK_STATUSES;

module.exports = mongoose.model('task', taskSchema);
