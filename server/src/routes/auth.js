const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

function publicUser(u) {
  return { id: u._id, name: u.name, email: u.email, role: u.role };
}

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  // Same message for unknown email and wrong password, so we do not reveal
  // which emails exist.
  const ok = user && user.active && (await bcrypt.compare(String(password), user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Invalid email or password.' });

  const token = jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '12h',
  });
  res.json({ token, user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// There is no public sign-up: a restaurant does not let strangers create
// staff accounts. Only a manager can create accounts.
router.post('/users', requireAuth, requireRole('manager'), async (req, res) => {
  const { name, email, password, role = 'waiter' } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required.' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (!['manager', 'waiter'].includes(role)) {
    return res.status(400).json({ error: 'role must be manager or waiter.' });
  }
  const exists = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (exists) return res.status(409).json({ error: 'A user with this email already exists.' });

  const passwordHash = await bcrypt.hash(String(password), 10);
  const user = await User.create({ name, email, passwordHash, role });
  res.status(201).json({ user: publicUser(user) });
});

// Waiters will need this list later to add collaborators, so any logged-in
// user can read it, but it only exposes names and roles.
router.get('/users', requireAuth, async (req, res) => {
  const users = await User.find({ active: true }).select('name role').sort('name');
  res.json({ users: users.map((u) => ({ id: u._id, name: u.name, role: u.role })) });
});

module.exports = router;