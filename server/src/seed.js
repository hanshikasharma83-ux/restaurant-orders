require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');

const users = [
  { name: 'Meera Manager', email: 'manager@demo.com', password: 'Manager@123', role: 'manager' },
  { name: 'Wasim Waiter', email: 'waiter1@demo.com', password: 'Waiter@123', role: 'waiter' },
  { name: 'Wanda Waiter', email: 'waiter2@demo.com', password: 'Waiter@123', role: 'waiter' },
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    await User.updateOne(
      { email: u.email },
      { $set: { name: u.name, role: u.role, passwordHash, active: true } },
      { upsert: true }
    );
  }
  console.log('Seeded users.');
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});