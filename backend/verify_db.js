require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

console.log('Connecting to Atlas...');
mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        console.log('✅ Connected to MongoDB Atlas!');

        const users = await User.find({}, 'name email role');
        console.log('\nCurrent Data in Database:');
        console.table(users.map(u => ({ Name: u.name, Email: u.email, Role: u.role, ID: u._id.toString() })));

        console.log('\nThis confirms that your application is reading/writing to the cloud database.');
        process.exit(0);
    })
    .catch(err => {
        console.error('❌ Connection Failed:', err.message);
        process.exit(1);
    });
