const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    title: {
      type: String,
      required: [true, 'Please provide an event title'],
      trim: true,
      maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot be more than 500 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Please provide an event date'],
    },
    startTime: {
      type: String,
      required: [true, 'Please provide a start time'],
    },
    endTime: {
      type: String,
      required: [true, 'Please provide an end time'],
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    eventType: {
      type: String,
      enum: ['meeting', 'personal', 'work', 'reminder', 'other'],
      default: 'other',
    },
    reminder: {
      type: Number, // minutes before event
      default: 30, // 30 minutes before
    },
    reminderSent: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['upcoming', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    color: {
      type: String,
      default: '#3B82F6', // default blue color
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient querying
eventSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('Event', eventSchema);
