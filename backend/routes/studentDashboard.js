const express = require('express');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Result = require('../models/Result');
const Fee = require('../models/Fee');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/student/dashboard
 * - For students: returns their attendance %, latest fee status and recent results
 * - For parents: accepts studentId query param (only allowed for their children)
 */
router.get('/dashboard', auth, async (req, res) => {
  try {
    const user = req.user;
    let studentId = req.query.studentId;

    if (user.role === 'student') {
      const s = await Student.findOne({ userId: user._id }).lean();
      if (!s) return res.status(404).json({ message: 'Student record not found.' });
      studentId = s._id;
    }

    if (!studentId) return res.status(400).json({ message: 'studentId required.' });

    if (user.role === 'parent') {
      const s = await Student.findOne({ _id: studentId, parentId: user._id }).lean();
      if (!s) return res.status(403).json({ message: 'Not allowed to view this student.' });
    }

    const list = await Attendance.find({ studentId }).lean();
    const total = list.length;
    const present = list.filter((a) => a.status === 'Present').length;
    const percent = total ? Math.round((present / total) * 100) : 0;

    const latestFee = await Fee.findOne({ studentId }).sort({ createdAt: -1 }).lean();
    const recentResults = await Result.find({ studentId }).sort({ createdAt: -1 }).limit(8).lean();

    res.json({ attendance: { total, present, percent }, fee: latestFee, recentResults });
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to fetch student dashboard.' });
  }
});

module.exports = router;
