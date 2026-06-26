require('dotenv').config();
const mongoose = require('mongoose');
const Student = require('./models/Student');

console.log('Connecting...');
mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        console.log('Connected. Updating students...');

        // Set default values for existing docs
        const res = await Student.updateMany(
            {},
            {
                $set: { isActive: true },
                $setOnInsert: { monthlyFee: 5000 } // Only set if missing? No, set for all if missing.
                // Actually updateMany doesn't support setOnInsert like upsert.
                // We'll just set it.
            }
        );

        // Also ensure monthlyFee is set if missing
        // We can't easily do "set if missing" in one go without a pipeline update or loop.
        // Let's just iterate to be safe and clear.

        const students = await Student.find({});
        for (const s of students) {
            if (s.isActive === undefined) s.isActive = true;
            if (!s.monthlyFee) s.monthlyFee = 5000;
            await s.save();
            console.log(`Updated ${s._id}`);
        }

        console.log(`Migration done. Processed ${students.length} students.`);
        process.exit(0);
    })
    .catch(e => {
        console.error(e);
        process.exit(1);
    });
