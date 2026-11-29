const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Checks the token and loads the user fresh from the DB on every request,
// so a deactivated user loses access immediately.
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in first.' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user || !user.active) {
      return res.status(401).json({ error: 'Account not found or disabled.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }
}

// Role check lives on the server, so hiding buttons in the UI is never the
// only protection.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Only a ${roles.join(' or ')} can do this.` });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };