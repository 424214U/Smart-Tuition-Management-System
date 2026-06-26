require('dotenv').config();
const mongoose = require('mongoose');
const Fee = require('./models/Fee');
const Student = require('./models/Student');
const User = require('./models/User');

console.log('Connecting...');
mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        console.log('Connected. Fetching all fees with deep population...');

        // Simulate the exact query used in the route
        const allFees = await Fee.find()
            .populate({
                path: 'studentId',
                populate: { path: 'userId', select: 'name email' }
            })
            .sort({ year: -1, month: -1 });

        console.log(`Found ${allFees.length} fee records.`);

        allFees.forEach((fee, i) => {
            const s = fee.studentId;
            const u = s ? s.userId : null;
            console.log(`[${i}] Fee ID: ${fee._id}`);
            console.log(`    Student ID: ${s ? s._id : 'NULL'}`);
            console.log(`    User ID: ${u ? u._id : 'NULL'}`);
            console.log(`    Name: ${u ? u.name : 'MISSING'}`);
            console.log(`    Email: ${u ? u.email : 'MISSING'}`);
            console.log('---');
        });

        process.exit(0);
    })
    .catch(e => {
        console.error(e);
        process.exit(1);
    });
