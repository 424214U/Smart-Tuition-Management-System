const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    date: { type: Date, required: true },
    // Subject-wise attendance so we can compute per‑subject percentages
    subject: { type: String, required: true },
    // Optional batch / class label (e.g. "10-A")
    batch: { type: String, default: '' },
    status: { type: String, enum: ['Present', 'Absent'], required: true },
  },
  { timestamps: true }
);

// Prevent duplicates for the same student + day + subject (+batch)
attendanceSchema.index({ studentId: 1, date: 1, subject: 1, batch: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
