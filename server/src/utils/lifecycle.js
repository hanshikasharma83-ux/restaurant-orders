const FLOW = ['placed', 'accepted', 'preparing', 'ready', 'served'];

// Returns null when the move is allowed. Otherwise it returns a message that
// explains why the move is not allowed, which is shown to the user as is.
function explainBadMove(from, to) {
  if (![...FLOW, 'cancelled'].includes(to)) return `"${to}" is not a valid status.`;
  if (from === to) return `The order is already ${from}.`;
  if (from === 'served') return 'This order is already served, so its status cannot change anymore.';
  if (from === 'cancelled') return 'This order is cancelled, so its status cannot change anymore.';

  if (to === 'cancelled') {
    if (['placed', 'accepted'].includes(from)) return null;
    return `An order cannot be cancelled once it is ${from}, because the kitchen has already started on it.`;
  }

  const i = FLOW.indexOf(from);
  const j = FLOW.indexOf(to);
  if (j === i + 1) return null;
  if (j < i) return `An order cannot go back from ${from} to ${to}.`;
  return `An order cannot skip from ${from} to ${to}. The next step is ${FLOW[i + 1]}.`;
}

module.exports = { explainBadMove };