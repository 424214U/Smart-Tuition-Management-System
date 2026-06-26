const express = require('express');
const jwt = require('jsonwebtoken');

const router = express.Router();

// In-memory mock DB
const users = [
  { _id: 't1', name: 'Demo Teacher', email: 'teacher@demo.com', password: 'teacher123', role: 'teacher' },
  { _id: 'p1', name: 'Parent One', email: 'parent@demo.com', password: 'parent123', role: 'parent' },
  { _id: 's1', name: 'Student One', email: 'student@demo.com', password: 'student123', role: 'student' },
];

const students = [
  { _id: 'stu1', userId: { _id: 's1', name: 'Student One', email: 'student@demo.com' }, parentId: 'p1', name: 'Student One', rollNo: '1', className: '10-A', subjects: ['Math','Science'], feeStatus: 'UNPAID' },
];

let attendance = [];
let results = [];
let fees = [];

function signToken(user) {
  return jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'fallback-secret', { expiresIn: '7d' });
}

// Auth: login
router.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  const u = users.find((x) => x.email === email);
  if (!u || u.password !== password) return res.status(401).json({ message: 'Invalid email or password.' });
  const token = signToken(u);
  const safe = { _id: u._id, name: u.name, email: u.email, role: u.role };
  res.json({ token, user: safe });
});

// Auth: me
router.get('/auth/me', (req, res) => {
  const raw = req.header('Authorization') || '';
  const token = raw.replace('Bearer ', '');
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    const u = users.find((x) => x._id === decoded.userId);
    if (!u) return res.status(401).json({ message: 'User not found.' });
    const safe = { _id: u._id, name: u.name, email: u.email, role: u.role };
    return res.json(safe);
  } catch (e) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
});

// Students list
router.get('/students', (req, res) => res.json(students));

// Teacher dashboard
router.get('/teacher/dashboard', (req, res) => {
  const totalStudents = students.length;
  const todayAttendanceCount = attendance.filter((a) => a.status === 'Present').length;
  const unpaidFeesCount = fees.filter((f) => f.status === 'UNPAID').length;
  res.json({ totalStudents, todayAttendanceCount, unpaidFeesCount });
});

// Attendance mark
router.post('/attendance', (req, res) => {
  const { date, subject, batch, records } = req.body;
  const saved = records.map((r, i) => {
    const rec = { _id: `a${attendance.length + i + 1}`, studentId: r.studentId, date, subject, batch, status: r.status, markedBy: 't1' };
    attendance.push(rec);
    return rec;
  });
  res.json({ message: 'Attendance saved (mock).', saved });
});

router.get('/attendance', (req, res) => {
  const { studentId } = req.query;
  if (!studentId) return res.status(400).json({ message: 'studentId required.' });
  const list = attendance.filter((a) => a.studentId === studentId);
  res.json({ list, total: list.length, present: list.filter((a) => a.status === 'Present').length, percent: list.length ? Math.round((list.filter((a) => a.status === 'Present').length / list.length) * 100) : 0 });
});

// Results
router.post('/results', (req, res) => {
  const { studentId, subject, marks, examName, maxMarks } = req.body;
  const r = { _id: `r${results.length + 1}`, studentId, subject, marks, examName, maxMarks, createdAt: new Date() };
  results.push(r);
  res.status(201).json(r);
});
router.get('/results', (req, res) => {
  const { studentId } = req.query;
  if (!studentId) return res.status(400).json({ message: 'studentId required.' });
  res.json(results.filter((r) => r.studentId === studentId));
});

// Fees
router.get('/fees', (req, res) => {
  const { studentId } = req.query;
  if (!studentId) return res.status(400).json({ message: 'studentId required.' });
  res.json(fees.filter((f) => f.studentId === studentId));
});
router.post('/fees', (req, res) => {
  const { studentId, amount, month, status, paidOn } = req.body;
  const f = { _id: `f${fees.length + 1}`, studentId, amount, month, status, paidOn: paidOn || null, createdAt: new Date() };
  fees.push(f);
  // Update student's feeStatus if present
  const s = students.find((x) => x._id === studentId || x.userId?._id === studentId);
  if (s) s.feeStatus = status === 'PAID' ? 'PAID' : 'UNPAID';
  res.json(f);
});

// Student dashboard
router.get('/student/dashboard', (req, res) => {
  const userHeader = req.header('Authorization') || '';
  const token = userHeader.replace('Bearer ', '');
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    const u = users.find((x) => x._id === decoded.userId);
    let studentId = req.query.studentId;
    if (u.role === 'student') {
      studentId = 'stu1';
    }
    if (!studentId) return res.status(400).json({ message: 'studentId required.' });
    const list = attendance.filter((a) => a.studentId === studentId);
    const total = list.length;
    const present = list.filter((a) => a.status === 'Present').length;
    const percent = total ? Math.round((present / total) * 100) : 0;
    const latestFee = fees.filter((f) => f.studentId === studentId).slice(-1)[0] || null;
    const recentResults = results.filter((r) => r.studentId === studentId).slice(-8).reverse();
    res.json({ attendance: { total, present, percent }, fee: latestFee, recentResults });
  } catch (e) {
    return res.status(401).json({ message: 'Invalid or missing token.' });
  }
});

module.exports = router;
