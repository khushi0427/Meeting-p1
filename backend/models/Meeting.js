const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  audioFileUrl: {
    type: String,
    required: true, // Stores the path to the uploaded file
  },
  transcript: {
    type: String,
    default: '',
  },
  segments: {
    type: Array,
    default: [],
  },
  diarization_status: {
    type: String,
    default: "pending",
  },
  summary: { type: String, default: "" },
  moments: { type: Array, default: [] },
  action_items: { type: Array, default: [] },
  decisions: { type: Array, default: [] },
  key_topics: { type: Array, default: [] },
  sentiment: { type: String, default: "" },
  speaker_stats: { type: Object, default: {} }
}, {
  timestamps: true, // Automatically provides createdAt
});

const Meeting = mongoose.model('Meeting', meetingSchema);
module.exports = Meeting;
