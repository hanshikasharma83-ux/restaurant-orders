require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const MenuItem = require('./models/MenuItem');

const users = [
  { name: 'Meera Manager', email: 'manager@demo.com', password: 'Manager@123', role: 'manager' },
  { name: 'Wasim Waiter', email: 'waiter1@demo.com', password: 'Waiter@123', role: 'waiter' },
  { name: 'Wanda Waiter', email: 'waiter2@demo.com', password: 'Waiter@123', role: 'waiter' },
];

const menu = [
  ['Paneer Tikka', 280], ['Veg Spring Rolls', 180], ['Dal Makhani', 240],
  ['Butter Naan', 50], ['Veg Biryani', 260], ['Masala Dosa', 150],
  ['Gulab Jamun', 90], ['Masala Chai', 40], ['Fresh Lime Soda', 70],
];

async function run() {
await mongoose.connect(process.env.MONGODB_URI, {
  maxIdleTimeMS: 30000,
  heartbeatFrequencyMS: 5000,
  serverSelectionTimeoutMS: 10000,
  family: 4,
});
  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    await User.updateOne(
      { email: u.email },
      { $set: { name: u.name, role: u.role, passwordHash, active: true } },
      { upsert: true }
    );
  }
  for (const [name, price] of menu) {
    await MenuItem.updateOne(
      { name },
      { $setOnInsert: { priceMinor: price * 100, isAvailable: true, archived: false } },
      { upsert: true }
    );
  }
  console.log('Seeded users and menu items.');
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});