const express = require('express');
const Fee = require('../models/Fee');
const Student = require('../models/Student');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

const canAccessStudent = async (user, studentId) => {
  if (user.role === 'teacher') return true;
  const s = await Student.findById(studentId).lean();
  if (!s) return false;
  if (user.role === 'student' && s.userId.toString() === user._id.toString()) return true;
  if (user.role === 'parent' && s.parentId && s.parentId.toString() === user._id.toString()) return true;
  return false;
};

// GET: Get fees for a student
// Query: ?studentId=...
router.get('/', auth, async (req, res) => {
  try {
    const { studentId } = req.query;

    // Debug log to trace the issue
    // console.log(`[DEBUG] GET /fees user=${req.user.email} role=${req.user.role} studentId=${studentId}`);

    // Allow teacher to view all fees if no studentId provided
    if (req.user.role === 'teacher' && !studentId) {
      const allFees = await Fee.find()
        .populate({
          path: 'studentId',
          populate: { path: 'userId', select: 'name email' } // Deep populate to get name/email
        })
        .sort({ year: -1, month: -1 });
      return res.json(allFees);
    }

    if (!studentId) {
      // If student/parent logs in, auto-detect studentId?
      // For now enforce passing studentId or fetch 'me'
      if (req.user.role === 'student') {
        const s = await Student.findOne({ userId: req.user._id });
        if (!s) return res.status(404).json({ message: 'Student profile not found' });
        const list = await Fee.find({ studentId: s._id }).sort({ year: -1, paidAmount: 1 }); // sorting so pending is top? Or desc date?
        // Show recent first
        return res.json(list);
      }
      return res.status(400).json({ message: 'studentId required.' });
    }

    const allowed = await canAccessStudent(req.user, studentId);
    if (!allowed) return res.status(403).json({ message: 'Not allowed to view this student.' });

    const list = await Fee.find({ studentId }).sort({ year: -1, month: -1 }).lean();
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to fetch fees.' });
  }
});

// POST: Student submits payment (claim)
router.post('/pay', auth, requireRole('student'), async (req, res) => {
  try {
    const { feeId, amount } = req.body;
    // Verify ownership
    const fee = await Fee.findById(feeId).populate('studentId');
    if (!fee) return res.status(404).json({ message: 'Fee record not found' });

    if (fee.studentId.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Update status to Verification Pending
    // We don't update 'paidAmount' yet, we assume the amount they claim is true?
    // Requirement 3: "Student can submit payment... Teacher... verify"
    // Let's store the claimed amount somewhere? or just mark as Pending Verify?
    // For now, let's allow them to set status to 'Verification Pending'
    // And maybe a note or temporary field?
    // The requirement implies they pay via gateway or external?
    // "Student can submit payment (full or partial)"
    // If it's a dummy app, maybe they just say "I paid 5000".

    fee.status = 'Verification Pending';
    // We can't update paidAmount until verified.
    await fee.save();

    res.json({ message: 'Payment submitted for verification', fee });

  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// PUT: Teacher verifies payment
router.put('/:id/verify', auth, requireRole('teacher'), async (req, res) => {
  try {
    const { paidAmount, status } = req.body;
    // Teacher sets the ACTUAL paid amount

    const fee = await Fee.findById(req.params.id);
    if (!fee) return res.status(404).json({ message: 'Fee not found' });

    if (paidAmount !== undefined) {
      fee.paidAmount = Number(paidAmount);
      fee.remainingAmount = fee.totalAmount - fee.paidAmount;
    }

    if (status) {
      fee.status = status;
    } else {
      // Auto-deduce status if not provided
      if (fee.remainingAmount <= 0) fee.status = 'Paid';
      else if (fee.paidAmount > 0) fee.status = 'Partial';
      else fee.status = 'Pending';
    }

    fee.verifiedByTeacher = true;
    await fee.save();

    res.json(fee);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// POST: Manual creation (Teacher only - fallback)
router.post('/manual', auth, requireRole('teacher'), async (req, res) => {
  try {
    const { studentId, month, year, monthlyFee, previousDue } = req.body;
    const total = Number(monthlyFee) + Number(previousDue || 0);

    const fee = await Fee.create({
      studentId,
      month,
      year,
      monthlyFee,
      previousDue: previousDue || 0,
      totalAmount: total,
      remainingAmount: total,
      status: 'Pending'
    });
    res.json(fee);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
