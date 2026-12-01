const mongoose = require('mongoose');

const STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'served', 'cancelled'];

// A line keeps a copy of the item name and the price at the moment it was
// added. If the manager changes the price later, old orders must not change.
// A line is never deleted. Voiding only marks it, so the original record stays.
const lineSchema = new mongoose.Schema({
  menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  itemName: { type: String, required: true },
  unitPriceMinor: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  instructions: { type: String, trim: true, default: '' },
  addedAt: { type: Date, default: Date.now },
  voided: { type: Boolean, default: false },
  voidReason: { type: String, default: '' },
  voidedAt: { type: Date },
  voidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

const orderSchema = new mongoose.Schema(
  {
    tableNumber: { type: String, required: true, trim: true },
    status: { type: String, enum: STATUSES, default: 'placed' },
    primaryWaiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    archived: { type: Boolean, default: false },
        // When someone last acknowledged the slow-order alert for this order.
    alertAcknowledgedAt: { type: Date, default: null },
    alertAcknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lines: [lineSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
module.exports.STATUSES = STATUSES;