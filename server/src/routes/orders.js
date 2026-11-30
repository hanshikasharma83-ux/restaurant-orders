const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const { requireAuth } = require('../middleware/auth');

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
// lines, never from a number sent by the browser.
function totalMinor(order) {
  return order.lines.reduce((sum, l) => sum + l.unitPriceMinor * l.quantity, 0);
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
    })),
    totalMinor: total,
    total: total / 100,
    createdAt: order.createdAt,
  };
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
  res.status(201).json({ order: present(order) });
});

router.get('/:id', loadOrder, (req, res) => {
  res.json({ order: present(req.order) });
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
  res.status(201).json({ order: present(order) });
});

router.post('/:id/archive', loadOrder, async (req, res) => {
  req.order.archived = true;
  await req.order.save();
  res.json({ order: present(req.order) });
});

router.post('/:id/restore', loadOrder, async (req, res) => {
  req.order.archived = false;
  await req.order.save();
  res.json({ order: present(req.order) });
});

module.exports = router;