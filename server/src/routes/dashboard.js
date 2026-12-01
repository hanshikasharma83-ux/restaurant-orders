const express = require('express');
const Order = require('../models/Order');
const OrderEvent = require('../models/OrderEvent');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { totalMinor } = require('./orders').helpers;
const { dayStart, dayEnd, todayString, formatIst } = require('../utils/dates');

const router = express.Router();

const DAY_MS = 24 * 60 * 60 * 1000;
const OPEN = ['placed', 'accepted', 'preparing', 'ready'];

router.get('/', requireAuth, async (req, res) => {
  // A manager sees every order. A waiter only sees numbers for their own orders.
  const isManager = req.user.role === 'manager';
  const scope = isManager
    ? {}
    : { $or: [{ primaryWaiter: req.user._id }, { collaborators: req.user._id }] };

  const today = todayString();
  const todayStart = dayStart(today);
  const todayEnd = dayEnd(today);
  const firstDay = new Date(todayStart.getTime() - 13 * DAY_MS);

  // The order has no "served at" field. The moment it was served is read from
  // its timeline, where every status change is recorded and cannot be edited.
  const servedMatch = {
    type: 'status_changed',
    'details.to': 'served',
    createdAt: { $gte: firstDay, $lt: todayEnd },
  };
  if (!isManager) {
    servedMatch.order = { $in: await Order.find(scope).distinct('_id') };
  }

  const [openOrders, placedToday, servedEventsToday, statusRows, waiterRows, perDayRows] =
    await Promise.all([
      Order.countDocuments({ ...scope, archived: false, status: { $in: OPEN } }),
      Order.countDocuments({ ...scope, createdAt: { $gte: todayStart, $lt: todayEnd } }),
      OrderEvent.find({ ...servedMatch, createdAt: { $gte: todayStart, $lt: todayEnd } }).select('order'),
      Order.aggregate([
        { $match: { ...scope, archived: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { ...scope, archived: false } },
        { $group: { _id: '$primaryWaiter', count: { $sum: 1 } } },
      ]),
      OrderEvent.aggregate([
        { $match: servedMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:30' } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

  // Revenue today: the value of the orders served today, without void lines.
  const servedIds = [...new Set(servedEventsToday.map((e) => e.order.toString()))];
  const servedOrders = await Order.find({ _id: { $in: servedIds } });
  const revenueMinor = servedOrders.reduce((sum, o) => sum + totalMinor(o), 0);

  const byStatus = Object.fromEntries(Order.STATUSES.map((s) => [s, 0]));
  statusRows.forEach((r) => {
    byStatus[r._id] = r.count;
  });

  const waiters = await User.find({ _id: { $in: waiterRows.map((r) => r._id) } }).select('name');
  const nameOf = Object.fromEntries(waiters.map((u) => [u._id.toString(), u.name]));
  const byWaiter = waiterRows
    .map((r) => ({ waiterId: r._id, name: nameOf[r._id.toString()] || 'Unknown', orders: r.count }))
    .sort((a, b) => b.orders - a.orders);

  // Always 14 days, oldest first, with 0 for days where nothing was served.
  const perDay = Object.fromEntries(perDayRows.map((r) => [r._id, r.count]));
  const servedPerDay = [];
  for (let i = 13; i >= 0; i -= 1) {
    const date = formatIst(new Date(todayStart.getTime() - i * DAY_MS)).slice(0, 10);
    servedPerDay.push({ date, count: perDay[date] || 0 });
  }

  res.json({
    today,
    headline: {
      openOrders,
      placedToday,
      servedToday: servedIds.length,
      revenueToday: revenueMinor / 100,
    },
    byStatus,
    byWaiter,
    servedPerDay,
  });
});

module.exports = router;