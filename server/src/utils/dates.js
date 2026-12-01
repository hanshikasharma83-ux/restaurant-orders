// The restaurant works in Indian Standard Time (UTC+5:30), but a server may run
// in UTC. A "day" is therefore always counted in IST, so an order placed at 1 am
// IST belongs to that day and not to the day before.
const OFFSET_MINUTES = 330;
const DAY_MS = 24 * 60 * 60 * 1000;

// "2026-12-01" -> the moment that day starts in IST, or null if it is not a date.
function dayStart(dateString) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateString));
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]) - OFFSET_MINUTES * 60 * 1000);
  return Number.isNaN(d.getTime()) ? null : d;
}

// The moment the next day starts, so a range can be written as start <= x < end.
function dayEnd(dateString) {
  const start = dayStart(dateString);
  return start ? new Date(start.getTime() + DAY_MS) : null;
}

// Today's date in IST as "YYYY-MM-DD".
function todayString() {
  return new Date(Date.now() + OFFSET_MINUTES * 60 * 1000).toISOString().slice(0, 10);
}

// A moment shown as "2026-12-01 14:35:07" in IST, for files people read.
function formatIst(date) {
  return new Date(date.getTime() + OFFSET_MINUTES * 60 * 1000)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
}

module.exports = { dayStart, dayEnd, todayString, formatIst };