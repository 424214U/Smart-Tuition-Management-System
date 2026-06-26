const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    month: { type: String, required: true }, // e.g. "January"
    year: { type: Number, required: true },  // e.g. 2025
    monthlyFee: { type: Number, required: true },
    previousDue: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true }, // monthlyFee + previousDue
    paidAmount: { type: Number, default: 0 },
    remainingAmount: { type: Number, default: 0 }, // totalAmount - paidAmount
    status: {
      type: String,
      enum: ['Pending', 'Partial', 'paid', 'Paid', 'Verification Pending'],
      default: 'Pending'
    },
    verifiedByTeacher: { type: Boolean, default: false },
    paymentDate: { type: Date },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Fee', feeSchema);
