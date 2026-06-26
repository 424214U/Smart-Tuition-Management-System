const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    subject: { type: String, required: true },
    marks: { type: Number, required: true },
    // Optional metadata so we can show richer result summaries
    examName: { type: String }, // e.g. "Unit Test 1"
    maxMarks: { type: Number }, // e.g. 100
  },
  { timestamps: true }
);

module.exports = mongoose.model('Result', resultSchema);
