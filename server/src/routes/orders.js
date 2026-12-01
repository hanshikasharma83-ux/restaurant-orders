const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const OrderEvent = require('../models/OrderEvent');
const MenuItem = require('../models/MenuItem');
const { requireAuth } = require('../middleware/auth');
const { recordEvent } = require('../utils/timeline');
const { explainBadMove } = require('../utils/lifecycle');

const router = express.Router();
router.use(requireAuth);

// A manager can open every order. A waiter can only open an order where they
// are the primary waiter or a collaborator.
function canAccess(order, user) {
  if (user.role === 'manager') return true;
  const id = user._id.toString();
  return (
    order.primaryWaiter.toString() === id ||
    order.collaborators.some((c) => c.toString() === id)
  );
}

// The total is always calculated on the server from the prices saved on the
// lines, never from a number sent by the browser. Void lines are not counted.
function totalMinor(order) {
  return order.lines
    .filter((l) => !l.voided)
    .reduce((sum, l) => sum + l.unitPriceMinor * l.quantity, 0);
}

function present(order) {
  const total = totalMinor(order);
  return {
    id: order._id,
    tableNumber: order.tableNumber,
    status: order.status,
    archived: order.archived,
    primaryWaiter: order.primaryWaiter,
    collaborators: order.collaborators,
    lines: order.lines.map((l) => ({
      id: l._id,
      menuItem: l.menuItem,
      itemName: l.itemName,
      unitPrice: l.unitPriceMinor / 100,
      quantity: l.quantity,
      instructions: l.instructions,
      voided: l.voided,
      voidReason: l.voidReason,
    })),
    totalMinor: total,
    total: total / 100,
    createdAt: order.createdAt,
  };
}

function presentEvent(e) {
  return { id: e._id, type: e.type, actor: e.actorName, details: e.details, at: e.createdAt };
}

async function loadOrder(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid order id.' });
  }
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (!canAccess(order, req.user)) {
    return res
      .status(403)
      .json({ error: 'You can only open orders you created or were added to.' });
  }
  req.order = order;
  next();
}

router.post('/', async (req, res) => {
  const tableNumber = String((req.body || {}).tableNumber || '').trim();
  if (!tableNumber) return res.status(400).json({ error: 'Table number is required.' });

  const order = await Order.create({ tableNumber, primaryWaiter: req.user._id });
  await recordEvent(order, req.user, 'order_created', { tableNumber });
  res.status(201).json({ order: present(order) });
});

router.get('/:id', loadOrder, (req, res) => {
  res.json({ order: present(req.order) });
});

router.get('/:id/timeline', loadOrder, async (req, res) => {
  const events = await OrderEvent.find({ order: req.order._id }).sort({ createdAt: 1, _id: 1 });
  res.json({ events: events.map(presentEvent) });
});

router.post('/:id/lines', loadOrder, async (req, res) => {
  const order = req.order;
  if (['served', 'cancelled'].includes(order.status)) {
    return res
      .status(400)
      .json({ error: `Lines cannot be added to an order that is ${order.status}.` });
  }

  const { menuItemId, quantity, instructions = '' } = req.body || {};
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
    return res.status(400).json({ error: 'Quantity must be a whole number from 1 to 99.' });
  }
  if (!mongoose.isValidObjectId(menuItemId)) {
    return res.status(400).json({ error: 'A valid menuItemId is required.' });
  }

  const item = await MenuItem.findById(menuItemId);
  if (!item || item.archived) {
    return res.status(400).json({ error: 'That menu item does not exist.' });
  }
  if (!item.isAvailable) {
    return res.status(400).json({ error: `${item.name} is not available right now.` });
  }

  order.lines.push({
    menuItem: item._id,
    itemName: item.name,
    unitPriceMinor: item.priceMinor,
    quantity: qty,
    instructions: String(instructions).trim(),
  });
  await order.save();

  const line = order.lines[order.lines.length - 1];
  await recordEvent(order, req.user, 'line_added', {
    lineId: line._id,
    itemName: line.itemName,
    quantity: line.quantity,
    instructions: line.instructions,
  });
  res.status(201).json({ order: present(order) });
});

// Marks a line as void. The line stays in the order, so the original record is
// kept, but it no longer counts in the total.
router.post('/:id/lines/:lineId/void', loadOrder, async (req, res) => {
  const order = req.order;
  if (['served', 'cancelled'].includes(order.status)) {
    return res
      .status(409)
      .json({ error: `Lines cannot be voided on an order that is ${order.status}.` });
  }

  const reason = String((req.body || {}).reason || '').trim();
  if (!reason) return res.status(400).json({ error: 'A reason is required to void a line.' });
  if (reason.length > 300) {
    return res.status(400).json({ error: 'The reason can be at most 300 characters.' });
  }
  if (!mongoose.isValidObjectId(req.params.lineId)) {
    return res.status(400).json({ error: 'Invalid line id.' });
  }

  const line = order.lines.id(req.params.lineId);
  if (!line) return res.status(404).json({ error: 'Line not found on this order.' });
  if (line.voided) return res.status(409).json({ error: 'This line is already void.' });

  line.voided = true;
  line.voidReason = reason;
  line.voidedAt = new Date();
  line.voidedBy = req.user._id;
  await order.save();

  await recordEvent(order, req.user, 'line_voided', {
    lineId: line._id,
    itemName: line.itemName,
    quantity: line.quantity,
    reason,
  });
  res.json({ order: present(order) });
});

// Moves the order to a new status, or cancels it. The rules live in
// utils/lifecycle.js. A move that is not allowed is rejected with the reason.
router.post('/:id/status', loadOrder, async (req, res) => {
  const to = String((req.body || {}).status || '').trim().toLowerCase();
  const from = req.order.status;

  const problem = explainBadMove(from, to);
  if (problem) return res.status(409).json({ error: problem });

  // The update only goes through if the status is still what we just checked,
  // so two people pressing a button at the same moment cannot both win.
  const updated = await Order.findOneAndUpdate(
    { _id: req.order._id, status: from },
    { status: to },
    { new: true }
  );
  if (!updated) {
    return res
      .status(409)
      .json({ error: 'This order was just changed by someone else. Please reload it.' });
  }

  await recordEvent(updated, req.user, 'status_changed', { from, to });
  res.json({ order: present(updated) });
});

router.post('/:id/notes', loadOrder, async (req, res) => {
  const text = String((req.body || {}).text || '').trim();
  if (!text) return res.status(400).json({ error: 'A note cannot be empty.' });
  if (text.length > 500) {
    return res.status(400).json({ error: 'A note can be at most 500 characters.' });
  }
  const event = await recordEvent(req.order, req.user, 'note_added', { text });
  res.status(201).json({ event: presentEvent(event) });
});

router.post('/:id/archive', loadOrder, async (req, res) => {
  req.order.archived = true;
  await req.order.save();
  await recordEvent(req.order, req.user, 'order_archived');
  res.json({ order: present(req.order) });
});

router.post('/:id/restore', loadOrder, async (req, res) => {
  req.order.archived = false;
  await req.order.save();
  await recordEvent(req.order, req.user, 'order_restored');
  res.json({ order: present(req.order) });
});

module.exports = router;
module.exports.helpers = { canAccess, totalMinor, present };