const express = require('express');
const Result = require('../models/Result');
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

// Teacher: upload result
router.post('/', auth, requireRole('teacher'), async (req, res) => {
  try {
    const { studentId, subject, marks, examName, maxMarks } = req.body;
    if (!studentId || !subject || marks == null) {
      return res.status(400).json({ message: 'studentId, subject and marks required.' });
    }
    const numericMarks = Number(marks);
    const numericMax = maxMarks != null ? Number(maxMarks) : undefined;

    if (Number.isFinite(numericMax) && numericMarks > numericMax) {
      return res.status(400).json({ message: 'Marks cannot be greater than max marks.' });
    }

    const r = await Result.create({
      studentId,
      subject,
      marks: numericMarks,
      examName,
      maxMarks: numericMax,
    });
    res.status(201).json(r);
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to save result.' });
  }
});

// Get results for a student
router.get('/', auth, async (req, res) => {
  try {
    const { studentId } = req.query;
    if (!studentId) return res.status(400).json({ message: 'studentId required.' });
    const allowed = await canAccessStudent(req.user, studentId);
    if (!allowed) return res.status(403).json({ message: 'Not allowed to view this student.' });

    const list = await Result.find({ studentId }).sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to fetch results.' });
  }
});

module.exports = router;
