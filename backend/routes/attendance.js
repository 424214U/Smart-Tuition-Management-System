const express = require('express');
const Attendance = require('../models/Attendance');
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

// Teacher: mark attendance (bulk: date + subject + batch + records)
router.post('/', auth, requireRole('teacher'), async (req, res) => {
  try {
    const { date, subject, batch, records } = req.body; // records: [{ studentId, status }]
    if (!date || !subject || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ message: 'Date, subject and records array required.' });
    }
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);

    // Optional batch / class label (e.g. "10-A")
    const batchLabel = batch || '';

    // Simple guard: if any attendance already exists for this date + subject + batch,
    // block a second run to avoid accidental duplicates for the same class/subject.
    const alreadyMarked = await Attendance.findOne({ date: d, subject, batch: batchLabel }).lean();
    if (alreadyMarked) {
      return res
        .status(400)
        .json({ message: 'Attendance already marked for this date and subject (and batch, if selected).' });
    }

    const ops = records.map((r) => ({
      updateOne: {
        filter: { studentId: r.studentId, date: d, subject, batch: batchLabel },
        update: {
          $set: {
            studentId: r.studentId,
            date: d,
            subject,
            batch: batchLabel,
            status: r.status,
          },
        },
        upsert: true,
      },
    }));
    await Attendance.bulkWrite(ops);
    res.json({ message: 'Attendance saved.', date: d });
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to save attendance.' });
  }
});

// Get attendance for a student (teacher: any; student: own; parent: own child)
router.get('/', auth, async (req, res) => {
  try {
    const { studentId, from, to } = req.query;
    if (!studentId) return res.status(400).json({ message: 'studentId required.' });
    const allowed = await canAccessStudent(req.user, studentId);
    if (!allowed) return res.status(403).json({ message: 'Not allowed to view this student.' });

    const q = { studentId };
    if (from) q.date = q.date || {}; if (from) q.date.$gte = new Date(from);
    if (to) q.date = q.date || {}; if (to) q.date.$lte = new Date(to);
    const list = await Attendance.find(q).sort({ date: -1 }).lean();

    const total = list.length;
    const present = list.filter((a) => a.status === 'Present').length;
    const percent = total ? Math.round((present / total) * 100) : 0;

    res.json({ list, total, present, percent });
  } catch (e) {
    res.status(500).json({ message: e.message || 'Failed to fetch attendance.' });
  }
});

module.exports = router;
