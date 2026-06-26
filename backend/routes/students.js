const express = require('express');
const User = require('../models/User');
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Teacher: Add student (creates User + Student, optionally Parent)
router.post('/', auth, requireRole('teacher'), async (req, res) => {
  try {
    const { name, email, password, parentName, parentEmail, batch } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password required.' });
    }
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Student email already exists.' });

    let parentId = null;
    if (parentEmail) {
      let parent = await User.findOne({ email: parentEmail });
      if (!parent) {
        parent = await User.create({
          name: parentName || 'Parent',
          email: parentEmail,
          password: 'parent123',
          role: 'parent',
        });
      }
      parentId = parent._id;
    }

    const user = await User.create({ name, email, password, role: 'student' });
    const student = await Student.create({
      userId: user._id,
      parentId,
      batch: batch || 'A'
    });

    // Auto-generate fee for the current month
    const today = new Date();
    await Fee.create({
      studentId: student._id,
      month: today.toLocaleString('default', { month: 'long' }),
      year: today.getFullYear(),
      monthlyFee: student.monthlyFee,
      previousDue: 0,
      totalAmount: student.monthlyFee,
      paidAmount: 0,
      remainingAmount: student.monthlyFee,
      status: 'Pending'
    });

    const u = await User.findById(user._id).select('-password');
    res.status(201).json({
      student: { _id: student._id, userId: user._id, parentId, ...u.toObject() },
    });
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to add student.' });
  }
});

// Teacher: list all; used for dropdowns and listing
router.get('/', auth, requireRole('teacher'), async (req, res) => {
  try {
    const { batch } = req.query;
    const filter = {};
    if (batch && batch !== 'All') filter.batch = batch;

    const list = await Student.find(filter)
      .populate('userId', 'name email')
      .populate('parentId', 'name email')
      .lean();
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to fetch students.' });
  }
});

// Student: get own record
router.get('/me', auth, requireRole('student'), async (req, res) => {
  try {
    const s = await Student.findOne({ userId: req.user._id })
      .populate('userId', 'name email')
      .populate('parentId', 'name email')
      .lean();
    if (!s) return res.status(404).json({ message: 'Student record not found.' });
    res.json(s);
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to fetch student.' });
  }
});

// Parent: get my children
router.get('/my-children', auth, requireRole('parent'), async (req, res) => {
  try {
    const list = await Student.find({ parentId: req.user._id })
      .populate('userId', 'name email')
      .lean();
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to fetch children.' });
  }
});

module.exports = router;
