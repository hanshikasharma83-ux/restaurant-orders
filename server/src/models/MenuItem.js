const mongoose = require('mongoose');

// Price is stored as an integer in paise (minor units) so money maths never
// suffers from floating point errors (0.1 + 0.2 !== 0.3).
const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    priceMinor: { type: Number, required: true, min: 0, validate: Number.isInteger },
    isAvailable: { type: Boolean, default: true },
    // Archived items are hidden from waiters but kept, because old order
    // lines still point at them.
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MenuItem', menuItemSchema);