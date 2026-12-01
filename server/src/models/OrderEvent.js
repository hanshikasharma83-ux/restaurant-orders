const mongoose = require('mongoose');

const TYPES = [
  'order_created',
  'status_changed',
  'line_added',
  'line_voided',
  'note_added',
   'order_archived',
  'order_restored',
   'collaborator_added',
  'collaborator_removed',
  'alert_acknowledged',
];
// One row per thing that happened to an order. Rows are only ever added,
// never changed or removed, so the history cannot be rewritten.
const eventSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    type: { type: String, enum: TYPES, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // The name is copied, so the history still reads correctly if a user is
    // renamed or disabled later.
    actorName: { type: String, required: true },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

eventSchema.index({ order: 1, createdAt: 1 });

// Only creating a new row is allowed. Any attempt to change or delete one
// through Mongoose is rejected, for every role.
eventSchema.pre('save', async function () {
  if (!this.isNew) throw new Error('Timeline events cannot be edited.');
});

const BLOCKED = [
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'findOneAndReplace',
  'replaceOne',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
];
eventSchema.pre(BLOCKED, async function () {
  throw new Error('Timeline events cannot be edited or deleted.');
});

module.exports = mongoose.model('OrderEvent', eventSchema);
module.exports.TYPES = TYPES;