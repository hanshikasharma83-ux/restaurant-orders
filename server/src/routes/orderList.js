const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');
const { totalMinor } = require('./orders').helpers;
const { dayStart, dayEnd, todayString, formatIst } = require('../utils/dates');
const { toCsv } = require('../utils/csv');

const router = express.Router();

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Looks up the primary waiters' names with one plain query. This replaces
// populate(): combined with the sort collation and paging, populate made the
// database connection drop for waiters, so the names are fetched separately.
async function waiterNames(orders) {
  const ids = [...new Set(orders.map((o) => o.primaryWaiter.toString()))];
  const users = await User.find({ _id: { $in: ids } }).select('name');
  return Object.fromEntries(users.map((u) => [u._id.toString(), u.name]));
}

// One list for everything: search, filters, sorting and pagination all happen
// in the database query, so the browser never receives orders it will not show.
router.get('/', requireAuth, async (req, res) => {
  const { q, status, waiter, from, to, archived } = req.query;
  const sortKey = ['createdAt', 'status', 'tableNumber'].includes(req.query.sort)
    ? req.query.sort
    : 'createdAt';
  const dir = req.query.dir === 'asc' ? 1 : -1;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const and = [];

  // A waiter only ever sees orders they are part of. A manager sees all.
  if (req.user.role !== 'manager') {
    and.push({ $or: [{ primaryWaiter: req.user._id }, { collaborators: req.user._id }] });
  }

  if (q && String(q).trim()) {
    and.push({ tableNumber: new RegExp(escapeRegex(String(q).trim()), 'i') });
  }

  if (status) {
    if (!Order.STATUSES.includes(status)) {
      return res
        .status(400)
        .json({ error: `status must be one of: ${Order.STATUSES.join(', ')}.` });
    }
    and.push({ status });
  }

  if (waiter) {
    if (!mongoose.isValidObjectId(waiter)) {
      return res.status(400).json({ error: 'waiter must be a valid user id.' });
    }
    and.push({ $or: [{ primaryWaiter: waiter }, { collaborators: waiter }] });
  }

  const range = {};
  if (from) {
    const start = dayStart(from);
    if (!start) return res.status(400).json({ error: 'from must be a date like 2026-12-01.' });
    range.$gte = start;
  }
  if (to) {
    const end = dayEnd(to);
    if (!end) return res.status(400).json({ error: 'to must be a date like 2026-12-01.' });
    range.$lt = end;
  }
  if (from || to) and.push({ createdAt: range });

  // Archived orders are hidden unless asked for.
  and.push({ archived: archived === 'true' });

  const filter = { $and: and };
  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .sort({ [sortKey]: dir, _id: dir })
    .collation({ locale: 'en', numericOrdering: true })
    .skip((page - 1) * limit)
    .limit(limit);
  const names = await waiterNames(orders);

  res.json({
    orders: orders.map((o) => ({
      id: o._id,
      tableNumber: o.tableNumber,
      status: o.status,
      archived: o.archived,
      primaryWaiter: { id: o.primaryWaiter, name: names[o.primaryWaiter.toString()] || 'Unknown' },
      collaboratorCount: o.collaborators.length,
      lineCount: o.lines.filter((l) => !l.voided).length,
      total: totalMinor(o) / 100,
      createdAt: o.createdAt,
    })),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

// The day's orders as a CSV file: every order placed that day (archived ones
// too), with its lines, total and status. Only a manager can export.
router.get('/export', requireAuth, requireRole('manager'), async (req, res) => {
  const date = String(req.query.date || todayString());
  const start = dayStart(date);
  if (!start) return res.status(400).json({ error: 'date must look like 2026-12-01.' });
  const end = dayEnd(date);

  const orders = await Order.find({ createdAt: { $gte: start, $lt: end } }).sort({ createdAt: 1 });
  const names = await waiterNames(orders);

  const rows = [
    ['Order ID', 'Table', 'Status', 'Primary waiter', 'Placed at (IST)', 'Lines', 'Total (INR)'],
  ];
  for (const o of orders) {
    const lines = o.lines
      .map((l) => {
        const note = l.instructions ? ` (${l.instructions})` : '';
        const voided = l.voided ? ` [VOID: ${l.voidReason}]` : '';
        return `${l.quantity} x ${l.itemName}${note}${voided}`;
      })
      .join(' | ');
    rows.push([
      o._id,
      o.tableNumber,
      o.status,
      names[o.primaryWaiter.toString()] || '',
      formatIst(o.createdAt),
      lines,
      (totalMinor(o) / 100).toFixed(2),
    ]);
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="orders-${date}.csv"`);
  // The leading mark helps Excel read the file as UTF-8.
  res.send('\uFEFF' + toCsv(rows));
});

module.exports = router;