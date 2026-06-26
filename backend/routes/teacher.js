const express = require('express');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/teacher/dashboard
 * Returns basic metrics for the teacher dashboard
 */
router.get('/dashboard', auth, requireRole('teacher'), async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayAttendanceCount = await Attendance.countDocuments({
      date: { $gte: today, $lt: tomorrow },
      status: 'Present',
    });

    const unpaidFeesCount = await Fee.countDocuments({ status: 'UNPAID' });

    res.json({ totalStudents, todayAttendanceCount, unpaidFeesCount });
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to fetch dashboard data.' });
  }
});

module.exports = router;
