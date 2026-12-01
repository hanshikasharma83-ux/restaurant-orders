const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const { requireAuth } = require('../middleware/auth');
const { canAccess } = require('./orders').helpers;
const { settings, activeAlertFilter } = require('../utils/alerts');
const { recordEvent } = require('../utils/timeline');

const router = express.Router();

// The alerts area, and the number shown in the navigation badge. A waiter only
// sees alerts for orders they are part of. A manager sees all of them.
router.get('/', requireAuth, async (req, res) => {
  const now = new Date();
  const filter = activeAlertFilter(now);
  if (req.user.role !== 'manager') {
    filter.$and = [{ $or: [{ primaryWaiter: req.user._id }, { collaborators: req.user._id }] }];
  }

  const orders = await Order.find(filter).sort({ createdAt: 1 }).populate('primaryWaiter', 'name');
  res.json({
    count: orders.length,
    settings: settings(),
    alerts: orders.map((o) => ({
      orderId: o._id,
      tableNumber: o.tableNumber,
      status: o.status,
      primaryWaiter: o.primaryWaiter ? o.primaryWaiter.name : null,
      minutesOpen: Math.floor((now - o.createdAt) / 60000),
    })),
  });
});

router.post('/:orderId/acknowledge', requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.orderId)) {
    return res.status(400).json({ error: 'Invalid order id.' });
  }
  const order = await Order.findById(req.params.orderId);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (!canAccess(order, req.user)) {
    return res
      .status(403)
      .json({ error: 'You can only open orders you created or were added to.' });
  }

  // The update only goes through if the alert is still active, so an alert
  // that is already cleared cannot be acknowledged twice.
  const now = new Date();
  const updated = await Order.findOneAndUpdate(
    { ...activeAlertFilter(now), _id: order._id },
    { alertAcknowledgedAt: now, alertAcknowledgedBy: req.user._id },
    { new: true }
  );
  if (!updated) {
    return res.status(409).json({ error: 'This order has no active alert right now.' });
  }

  await recordEvent(updated, req.user, 'alert_acknowledged', {
    minutesOpen: Math.floor((now - updated.createdAt) / 60000),
  });
  res.json({ ok: true });
});

module.exports = router;