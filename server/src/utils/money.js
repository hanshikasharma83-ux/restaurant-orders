// Converts a rupee amount from the API (e.g. 249.5) into integer paise.
// Returns null when the value is not a valid, non-negative amount.
function rupeesToMinor(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

module.exports = { rupeesToMinor };