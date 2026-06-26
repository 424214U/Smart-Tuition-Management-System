require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Student = require('./models/Student');
const Attendance = require('./models/Attendance');
const Result = require('./models/Result');
const Fee = require('./models/Fee');

const MONGODB_URI = process.env.MONGO_URI;


async function seed() {
  await mongoose.connect(MONGODB_URI);
  await User.deleteMany({});
  await Student.deleteMany({});
  await Attendance.deleteMany({});
  await Result.deleteMany({});
  await Fee.deleteMany({});

  const teacher = await User.create({
    name: 'Admin Teacher',
    email: 'teacher@demo.com',
    password: 'teacher123',
    role: 'teacher',
  });

  const parent1 = await User.create({
    name: 'Parent One',
    email: 'parent@demo.com',
    password: 'parent123',
    role: 'parent',
  });

  const stu1User = await User.create({
    name: 'Student One',
    email: 'student@demo.com',
    password: 'student123',
    role: 'student',
  });
  const stu1 = await Student.create({ userId: stu1User._id, parentId: parent1._id });

  const stu2User = await User.create({
    name: 'Student Two',
    email: 'student2@demo.com',
    password: 'student123',
    role: 'student',
  });
  const stu2 = await Student.create({ userId: stu2User._id, parentId: parent1._id });

  const dates = [new Date(), new Date(Date.now() - 864e5), new Date(Date.now() - 2 * 864e5)];
  for (const d of dates) {
    d.setHours(0, 0, 0, 0);
    await Attendance.create({ studentId: stu1._id, date: d, subject: 'Math', status: 'Present' });
    await Attendance.create({ studentId: stu2._id, date: d, subject: 'Math', status: Math.random() > 0.5 ? 'Present' : 'Absent' });
  }

  await Result.create([
    { studentId: stu1._id, subject: 'Math', marks: 85 },
    { studentId: stu1._id, subject: 'Science', marks: 90 },
    { studentId: stu2._id, subject: 'Math', marks: 78 },
  ]);

  await Fee.create([
    { studentId: stu1._id, status: 'Paid', period: 'January 2025' },
    { studentId: stu2._id, status: 'Pending', period: 'January 2025' },
  ]);

  console.log('Seed done. Demo accounts:');
  console.log('  Teacher: teacher@demo.com / teacher123');
  console.log('  Parent:  parent@demo.com / parent123');
  console.log('  Student: student@demo.com / student123');
  console.log('  Student: student2@demo.com / student123');
  process.exit(0);
}
seed().catch((e) => { console.error(e); process.exit(1); });
