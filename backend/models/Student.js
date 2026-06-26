const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isActive: { type: Boolean, default: true },
  monthlyFee: { type: Number, default: 5000 },
  batch: { type: String, enum: ['A', 'B', 'C'], default: 'A' },
}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
