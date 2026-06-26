require('dotenv').config();
const mongoose = require('mongoose');
const Student = require('./models/Student');
const Fee = require('./models/Fee');

console.log('Connecting...');
mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        console.log('Connected. Checking for missing fees...');

        const today = new Date();
        const currentMonth = today.toLocaleString('default', { month: 'long' });
        const currentYear = today.getFullYear();

        const students = await Student.find({ isActive: true });
        let count = 0;

        for (const student of students) {
            const existingFee = await Fee.findOne({
                studentId: student._id,
                month: currentMonth,
                year: currentYear
            });

            if (!existingFee) {
                console.log(`Generating missing fee for student ${student._id}...`);
                await Fee.create({
                    studentId: student._id,
                    month: currentMonth,
                    year: currentYear,
                    monthlyFee: student.monthlyFee || 5000,
                    previousDue: 0,
                    totalAmount: student.monthlyFee || 5000,
                    paidAmount: 0,
                    remainingAmount: student.monthlyFee || 5000,
                    status: 'Pending'
                });
                count++;
            }
        }

        console.log(`Done. Generated ${count} missing fee records.`);
        process.exit(0);
    })
    .catch(e => {
        console.error(e);
        process.exit(1);
    });
