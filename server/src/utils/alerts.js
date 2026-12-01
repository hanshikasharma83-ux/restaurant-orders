// An order is "slow" when it has been open for longer than SLOW_ORDER_MINUTES
// without reaching Ready. If someone acknowledges the alert, it stays hidden
// for ALERT_REPEAT_MINUTES, and comes back if the order is still not Ready.
const OPEN_STATUSES = ['placed', 'accepted', 'preparing'];

function settings() {
  return {
    slowMinutes: Number(process.env.SLOW_ORDER_MINUTES) || 15,
    repeatMinutes: Number(process.env.ALERT_REPEAT_MINUTES) || 10,
  };
}

// The database filter that finds orders with an active alert right now.
// Nothing is stored as "alerting": it is worked out from the times each time
// the list is asked for, so there is no timer to keep running.
function activeAlertFilter(now = new Date()) {
  const { slowMinutes, repeatMinutes } = settings();
  return {
    status: { $in: OPEN_STATUSES },
    archived: false,
    createdAt: { $lte: new Date(now.getTime() - slowMinutes * 60 * 1000) },
    $or: [
      { alertAcknowledgedAt: null },
      { alertAcknowledgedAt: { $lte: new Date(now.getTime() - repeatMinutes * 60 * 1000) } },
    ],
  };
}

module.exports = { settings, activeAlertFilter };