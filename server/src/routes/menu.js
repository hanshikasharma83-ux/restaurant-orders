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
// Changes many items at once. Each item is handled on its own, so one bad
// entry (a negative price, an unknown id) is rejected with a reason while the
// others still go through. The reply says what happened to every item.
router.post('/bulk', requireRole('manager'), async (req, res) => {
  const updates = (req.body || {}).updates;
  if (!Array.isArray(updates) || updates.length === 0) {
    return res.status(400).json({ error: 'updates must be a list with at least one item.' });
  }
  if (updates.length > 100) {
    return res.status(400).json({ error: 'You can change at most 100 items at once.' });
  }

  const results = [];
  for (const raw of updates) {
    const entry = raw || {};
    const result = { id: String(entry.id || ''), ok: false };
    const reject = (reason) => {
      result.error = reason;
      results.push(result);
    };

    if (!mongoose.isValidObjectId(result.id)) {
      reject('Invalid menu item id.');
      continue;
    }
    if (entry.price === undefined && entry.isAvailable === undefined) {
      reject('Nothing to change: give a price or isAvailable.');
      continue;
    }

    let priceMinor;
    if (entry.price !== undefined) {
      priceMinor = rupeesToMinor(entry.price);
      if (priceMinor === null) {
        reject('Price must be a number that is 0 or more.');
        continue;
      }
    }
    if (entry.isAvailable !== undefined && typeof entry.isAvailable !== 'boolean') {
      reject('isAvailable must be true or false.');
      continue;
    }

    const item = await MenuItem.findById(result.id);
    if (!item) {
      reject('Menu item not found.');
      continue;
    }
    if (item.archived) {
      result.name = item.name;
      reject('This item is archived. Restore it before changing it.');
      continue;
    }

    result.name = item.name;
    if (priceMinor !== undefined) item.priceMinor = priceMinor;
    if (entry.isAvailable !== undefined) item.isAvailable = entry.isAvailable;
    await item.save();
    result.ok = true;
    results.push(result);
  }

  const updated = results.filter((r) => r.ok).length;
  res.json({ updated, rejected: results.length - updated, results });
});

module.exports = router;