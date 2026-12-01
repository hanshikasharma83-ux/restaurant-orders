const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { recordEvent } = require('../utils/timeline');
const { present } = require('./orders').helpers;

const router = express.Router();

// Only the primary waiter or a manager decides who is on an order. A
// collaborator can update the order but cannot add or remove other people.
async function loadForTeamChange(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid order id.' });
  }
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const isPrimary = order.primaryWaiter.toString() === req.user._id.toString();
  if (req.user.role !== 'manager' && !isPrimary) {
    return res
      .status(403)
      .json({ error: 'Only the primary waiter or a manager can change who is on an order.' });
  }
  req.order = order;
  next();
}

router.post('/:id/collaborators', requireAuth, loadForTeamChange, async (req, res) => {
  const { userId } = req.body || {};
  if (!mongoose.isValidObjectId(userId)) {
    return res.status(400).json({ error: 'A valid userId is required.' });
  }

  const waiter = await User.findOne({ _id: userId, role: 'waiter', active: true });
  if (!waiter) return res.status(400).json({ error: 'That person is not an active waiter.' });

  const order = req.order;
  if (order.primaryWaiter.toString() === waiter._id.toString()) {
    return res.status(400).json({ error: `${waiter.name} is already the primary waiter.` });
  }
  if (order.collaborators.some((c) => c.toString() === waiter._id.toString())) {
    return res.status(409).json({ error: `${waiter.name} is already on this order.` });
  }

  order.collaborators.push(waiter._id);
  await order.save();
  await recordEvent(order, req.user, 'collaborator_added', {
    userId: waiter._id,
    name: waiter.name,
  });
  res.status(201).json({ order: present(order) });
});

router.delete('/:id/collaborators/:userId', requireAuth, loadForTeamChange, async (req, res) => {
  const order = req.order;
  const target = order.collaborators.find((c) => c.toString() === req.params.userId);
  if (!target) return res.status(404).json({ error: 'That person is not a collaborator.' });

  const waiter = await User.findById(target).select('name');
  order.collaborators.pull(target);
  await order.save();
  await recordEvent(order, req.user, 'collaborator_removed', {
    userId: target,
    name: waiter ? waiter.name : 'Unknown',
  });
  res.json({ order: present(order) });
});

module.exports = router;