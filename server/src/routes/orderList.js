const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const { requireAuth } = require('../middleware/auth');
const { totalMinor } = require('./orders').helpers;
const { dayStart, dayEnd } = require('../utils/dates');

const router = express.Router();

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
    .limit(limit)
    .populate('primaryWaiter', 'name');

  res.json({
    orders: orders.map((o) => ({
      id: o._id,
      tableNumber: o.tableNumber,
      status: o.status,
      archived: o.archived,
      primaryWaiter: o.primaryWaiter ? { id: o.primaryWaiter._id, name: o.primaryWaiter.name } : null,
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

module.exports = router;