// Resets the demo database: removes every order, then creates a clean set of
// demo orders spread over the last days, so the dashboard chart, the slow-order
// alerts and every order status have something to show.
// The order times are set on purpose by this script (they are not real events).
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const MenuItem = require('./models/MenuItem');
const Order = require('./models/Order');
const OrderEvent = require('./models/OrderEvent');

const MIN = 60 * 1000;
const DAY = 1440; // minutes in a day
const FLOW = ['placed', 'accepted', 'preparing', 'ready', 'served'];
const STEP_MINUTES = { accepted: 3, preparing: 10, ready: 20, served: 28, cancelled: 4 };

const W1 = 'waiter1@demo.com';
const W2 = 'waiter2@demo.com';

const USERS = [
  { name: 'Meera Manager', email: 'manager@demo.com', password: 'Manager@123', role: 'manager' },
  { name: 'Wasim Waiter', email: W1, password: 'Waiter@123', role: 'waiter' },
  { name: 'Wanda Waiter', email: W2, password: 'Waiter@123', role: 'waiter' },
];

const MENU = [
  ['Paneer Tikka', 280], ['Veg Spring Rolls', 180], ['Dal Makhani', 240],
  ['Butter Naan', 50], ['Veg Biryani', 260], ['Masala Dosa', 150],
  ['Gulab Jamun', 90], ['Masala Chai', 40], ['Fresh Lime Soda', 70],
];

// ago = how many minutes ago the order was placed.
// A line is [item, quantity, instructions, voidReason].
const ORDERS = [
  // Served on earlier days, so the 14-day chart has bars.
  { table: '3', ago: 1 * DAY + 300, status: 'served', waiter: W1, lines: [['Paneer Tikka', 2, 'extra spicy'], ['Butter Naan', 4]] },
  { table: '8', ago: 1 * DAY + 200, status: 'served', waiter: W2, lines: [['Veg Biryani', 2], ['Masala Chai', 2]] },
  { table: '4', ago: 2 * DAY + 260, status: 'served', waiter: W1, lines: [['Dal Makhani', 1], ['Butter Naan', 2]] },
  { table: '6', ago: 2 * DAY + 120, status: 'served', waiter: W2, lines: [['Masala Dosa', 3]] },
  { table: '1', ago: 2 * DAY + 60, status: 'served', waiter: W1, lines: [['Gulab Jamun', 2], ['Fresh Lime Soda', 2]] },
  { table: '9', ago: 4 * DAY + 180, status: 'served', waiter: W1, lines: [['Veg Biryani', 1], ['Fresh Lime Soda', 1]] },
  { table: '2', ago: 5 * DAY + 200, status: 'served', waiter: W2, lines: [['Paneer Tikka', 1], ['Butter Naan', 2]] },
  { table: '5', ago: 6 * DAY + 220, status: 'served', waiter: W1, lines: [['Masala Dosa', 2], ['Masala Chai', 2]] },
  { table: '7', ago: 8 * DAY + 240, status: 'served', waiter: W2, lines: [['Dal Makhani', 2], ['Butter Naan', 3]] },
  { table: '10', ago: 10 * DAY + 240, status: 'served', waiter: W1, lines: [['Veg Spring Rolls', 2], ['Masala Chai', 1]] },
  // Cancelled yesterday.
  { table: '11', ago: 1 * DAY + 50, status: 'cancelled', waiter: W2, lines: [['Veg Spring Rolls', 1]] },
  // Served earlier today.
  { table: '17', ago: 90, status: 'served', waiter: W1, lines: [['Dal Makhani', 2], ['Butter Naan', 3]] },
  { table: '18', ago: 70, status: 'served', waiter: W2, lines: [['Veg Biryani', 1], ['Gulab Jamun', 2]] },
  // Open right now. The first two have been open long enough to raise an alert.
  { table: '12', ago: 45, status: 'preparing', waiter: W1, collaborator: W2,
    lines: [['Paneer Tikka', 1, 'no onions'], ['Butter Naan', 2], ['Gulab Jamun', 1, '', 'Customer changed their mind']] },
  { table: '14', ago: 25, status: 'accepted', waiter: W2, lines: [['Veg Biryani', 1]] },
  { table: '16', ago: 12, status: 'ready', waiter: W2, lines: [['Masala Dosa', 1], ['Fresh Lime Soda', 1]] },
  { table: '15', ago: 6, status: 'placed', waiter: W1, lines: [['Masala Chai', 2]] },
];

async function makeOrder(spec, users, menu, now) {
  const placedAt = new Date(now - spec.ago * MIN);
  const waiter = users[spec.waiter];

  const lines = spec.lines.map(([name, quantity, instructions = '', voidReason = '']) => ({
    menuItem: menu[name]._id,
    itemName: name,
    unitPriceMinor: menu[name].priceMinor,
    quantity,
    instructions,
    addedAt: placedAt,
    voided: Boolean(voidReason),
    voidReason,
    voidedAt: voidReason ? placedAt : undefined,
    voidedBy: voidReason ? waiter._id : undefined,
  }));

  const order = await Order.create({
    tableNumber: spec.table,
    status: spec.status,
    primaryWaiter: waiter._id,
    collaborators: spec.collaborator ? [users[spec.collaborator]._id] : [],
    lines,
    createdAt: placedAt,
  });

  const events = [];
  const add = (at, type, actor, details) =>
    events.push({ order: order._id, type, actor: actor._id, actorName: actor.name, details, createdAt: at });

  add(placedAt, 'order_created', waiter, { tableNumber: spec.table });
  if (spec.collaborator) {
    const c = users[spec.collaborator];
    add(new Date(placedAt.getTime() + 1 * MIN), 'collaborator_added', waiter, { userId: c._id, name: c.name });
  }
  for (const l of lines) {
    const at = new Date(placedAt.getTime() + 1 * MIN);
    add(at, 'line_added', waiter, { lineId: l._id, itemName: l.itemName, quantity: l.quantity, instructions: l.instructions });
    if (l.voided) {
      add(new Date(at.getTime() + 1 * MIN), 'line_voided', waiter, {
        lineId: l._id, itemName: l.itemName, quantity: l.quantity, reason: l.voidReason,
      });
    }
  }

  const path = spec.status === 'cancelled' ? ['placed', 'cancelled'] : FLOW.slice(0, FLOW.indexOf(spec.status) + 1);
  for (let i = 1; i < path.length; i += 1) {
    const at = new Date(Math.min(placedAt.getTime() + STEP_MINUTES[path[i]] * MIN, now));
    add(at, 'status_changed', waiter, { from: path[i - 1], to: path[i] });
  }

  await OrderEvent.insertMany(events);
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);

  // The timeline cannot be edited or deleted through the app. This reset is a
  // one-off maintenance script, so it clears the collection directly in the database.
  await Order.deleteMany({});
  await OrderEvent.collection.deleteMany({});

  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    await User.updateOne(
      { email: u.email },
      { $set: { name: u.name, role: u.role, passwordHash, active: true } },
      { upsert: true }
    );
  }

  const names = MENU.map(([name]) => name);
  await MenuItem.deleteMany({ name: { $nin: names } });
  for (const [name, price] of MENU) {
    await MenuItem.updateOne(
      { name },
      { $set: { priceMinor: price * 100, isAvailable: true, archived: false } },
      { upsert: true }
    );
  }

  const users = Object.fromEntries((await User.find()).map((u) => [u.email, u]));
  const menu = Object.fromEntries((await MenuItem.find()).map((m) => [m.name, m]));

  const now = Date.now();
  for (const spec of ORDERS) {
    await makeOrder(spec, users, menu, now);
  }

  console.log(`Demo data ready: ${ORDERS.length} orders.`);
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});