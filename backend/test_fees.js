require('dotenv').config();
const mongoose = require('mongoose');
const { generateMonthlyFees } = require('./cron');

// Override Date to simulate 1st of the month if needed, 
// or let's modify the function to accept a 'force' param?
// Ah, the cron.js function has `if (today.getDate() !== 1) return;`
// We need to bypass that for testing.
// I'll create a wrapper or just copy-paste logic for testing?
// Better: I'll modify cron.js to export a 'force' version or I'll just write a script that does it manually here.

console.log('Connecting to DB...');
mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        console.log('Connected. Running manual fee generation logic (forcing 1st of month check override)...');

        // Import logic but bypass date check
        const Student = require('./models/Student');
        const Fee = require('./models/Fee');

        const currentMonth = new Date().toLocaleString('default', { month: 'long' });
        const currentYear = new Date().getFullYear();

        const students = await Student.find({ isActive: true });
        console.log(`Found ${students.length} active students.`);

        for (const student of students) {
            const existingFee = await Fee.findOne({
                studentId: student._id,
                month: currentMonth,
                year: currentYear
            });

            if (existingFee) {
                console.log(`Fee already exists for ${student.userId}`);
                // Check its details
                console.log(`  > ${existingFee.month} fee: ${existingFee.totalAmount} (Status: ${existingFee.status})`);
                continue;
            }

            console.log(`Generating new fee for ${student.userId}...`);

            // Logic from cron.js
            const pendingFees = await Fee.find({
                studentId: student._id,
                status: { $in: ['Pending', 'Partial', 'Verification Pending'] }
            });

            let previousDue = 0;
            pendingFees.forEach(f => previousDue += f.remainingAmount);

            const monthlyFee = student.monthlyFee || 5000;
            const totalAmount = monthlyFee + previousDue;

            await Fee.create({
                studentId: student._id,
                month: currentMonth,
                year: currentYear,
                monthlyFee: monthlyFee,
                previousDue: previousDue,
                totalAmount: totalAmount,
                paidAmount: 0,
                remainingAmount: totalAmount,
                status: 'Pending'
            });
            console.log(`  > Created fee: ₹${totalAmount}`);
        }

        console.log('Done.');
        process.exit(0);
    })
    .catch(e => {
        console.error(e);
        process.exit(1);
    });
