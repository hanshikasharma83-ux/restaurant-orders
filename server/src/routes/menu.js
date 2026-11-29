const express = require('express');
const mongoose = require('mongoose');
const MenuItem = require('../models/MenuItem');
const { requireAuth, requireRole } = require('../middleware/auth');
const { rupeesToMinor } = require('../utils/money');

const router = express.Router();
router.use(requireAuth);

function present(item) {
  return {
    id: item._id,
    name: item.name,
    price: item.priceMinor / 100,
    priceMinor: item.priceMinor,
    isAvailable: item.isAvailable,
    archived: item.archived,
  };
}

function validId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid menu item id.' });
  }
  next();
}

// Everyone logged in can read the menu. Waiters only see non-archived items;
// managers can ask for archived ones too.
router.get('/', async (req, res) => {
  const filter = {};
  const wantsArchived = req.query.includeArchived === 'true' && req.user.role === 'manager';
  if (!wantsArchived) filter.archived = false;
  const items = await MenuItem.find(filter).sort('name');
  res.json({ items: items.map(present) });
});

router.post('/', requireRole('manager'), async (req, res) => {
  const { name, price, isAvailable = true } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Name is required.' });
  const priceMinor = rupeesToMinor(price);
  if (priceMinor === null) {
    return res.status(400).json({ error: 'Price must be a number that is 0 or more.' });
  }
  const item = await MenuItem.create({ name, priceMinor, isAvailable: Boolean(isAvailable) });
  res.status(201).json({ item: present(item) });
});

router.patch('/:id', requireRole('manager'), validId, async (req, res) => {
  const item = await MenuItem.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Menu item not found.' });

  const { name, price, isAvailable } = req.body || {};
  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ error: 'Name cannot be empty.' });
    item.name = String(name).trim();
  }
  if (price !== undefined) {
    const priceMinor = rupeesToMinor(price);
    if (priceMinor === null) {
      return res.status(400).json({ error: 'Price must be a number that is 0 or more.' });
    }
    item.priceMinor = priceMinor;
  }
  if (isAvailable !== undefined) item.isAvailable = Boolean(isAvailable);

  await item.save();
  res.json({ item: present(item) });
});

router.post('/:id/archive', requireRole('manager'), validId, async (req, res) => {
  const item = await MenuItem.findByIdAndUpdate(req.params.id, { archived: true }, { new: true });
  if (!item) return res.status(404).json({ error: 'Menu item not found.' });
  res.json({ item: present(item) });
});

router.post('/:id/restore', requireRole('manager'), validId, async (req, res) => {
  const item = await MenuItem.findByIdAndUpdate(req.params.id, { archived: false }, { new: true });
  if (!item) return res.status(404).json({ error: 'Menu item not found.' });
  res.json({ item: present(item) });
});

module.exports = router;