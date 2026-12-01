// Turns one cell value into safe CSV text.
function cell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  // A cell that starts with = + - or @ can run as a formula when the file is
  // opened in Excel. A leading apostrophe makes it plain text.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCsv(rows) {
  return rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

module.exports = { toCsv };