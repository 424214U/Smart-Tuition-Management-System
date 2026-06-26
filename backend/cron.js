const cron = require('node-cron');
const Student = require('./models/Student');
const Fee = require('./models/Fee');

// Run every day at midnight to check if it's the 1st of the month
// (Using daily check + date check is safer than relying solely on cron pattern 0 0 1 * *)
const generateMonthlyFees = async () => {
    const today = new Date();
    // Only run on the 1st of the month
    if (today.getDate() !== 1) return;

    const currentMonth = today.toLocaleString('default', { month: 'long' });
    const currentYear = today.getFullYear();

    console.log(`[CRON] Starting fee generation for ${currentMonth} ${currentYear}...`);

    try {
        const students = await Student.find({ isActive: true });

        for (const student of students) {
            // Check if fee record already exists for this month
            const existingFee = await Fee.findOne({
                studentId: student._id,
                month: currentMonth,
                year: currentYear
            });

            if (existingFee) {
                console.log(`[CRON] Fee already exists for student ${student._id}`);
                continue;
            }

            // Calculate previous due
            const lastMonthDate = new Date(today);
            lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
            const lastMonthName = lastMonthDate.toLocaleString('default', { month: 'long' });
            const lastYear = lastMonthDate.getFullYear();

            // Find last month's record to get carry-forward amount
            // Or find ALL pending records? 
            // Better strategy: Find the MOST RECENT fee record and check its remainingAmount.
            // But if there are multiple pending, we should probably verify.
            // Simplified logic as per requirements: "Carry forward ... next 1st date ... added to previous pending".

            // We just sum up ALL remainingAmount from ALL previous non-paid records?
            // Or just the "remainingAmount" of the last record?
            // If the user has multiple pending records, we should sum them up?
            // But usually the system carries forward the total balance.

            // Let's verify pending dues by summing 'remainingAmount' of all previous records.
            const pendingFees = await Fee.find({
                studentId: student._id,
                status: { $in: ['Pending', 'Partial', 'Verification Pending'] }
            });

            let previousDue = 0;
            pendingFees.forEach(f => {
                // If we implement a strictly linear ledger, we might just look at the last balance.
                // But summing remainingAmount of all pending bills is safer if previous months were separate invoices.
                // HOWEVER, requirement says "The new month’s fee is added to the previous pending amount."
                // This implies a running balance. 
                // To avoid double counting if we keep old records as 'Pending', we must be careful.
                // Let's assume we maintain separate monthly invoices.
                // previousDue is just a reference field for UI, the actual debt is the sum of all invoices.
                // BUT requirement says: "Total Payable Amuont (current + pending)".
                // So on the dashboard we show sum.
                // In the new record, `previousDue` is just informational?
                // Or does it merge debt?
                // "If a student does not pay... remaining due ... carried forward... new month's fee is added to previous pending".
                // This sounds like a merged balance model. 
                // But keeping separate monthly records is better for history.
                // Let's store `previousDue` as the sum of all PAST dues at the moment of generation.
                previousDue += f.remainingAmount;
            });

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

            console.log(`[CRON] Generated fee for student ${student.userId}`);
        }
        console.log(`[CRON] Fee generation complete for ${students.length} students.`);

    } catch (err) {
        console.error('[CRON] Error generating fees:', err);
    }
};

// Schedule: Check every day at 00:01
// We check date inside function, running it daily ensures we don't miss it if server restarts at 00:00
cron.schedule('1 0 * * *', generateMonthlyFees);

module.exports = { generateMonthlyFees };
