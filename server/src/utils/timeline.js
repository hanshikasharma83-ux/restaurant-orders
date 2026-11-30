const OrderEvent = require('../models/OrderEvent');

// One small function used everywhere, so every change is recorded the same way.
async function recordEvent(order, actor, type, details = {}) {
  return OrderEvent.create({
    order: order._id,
    type,
    actor: actor._id,
    actorName: actor.name,
    details,
  });
}

module.exports = { recordEvent };