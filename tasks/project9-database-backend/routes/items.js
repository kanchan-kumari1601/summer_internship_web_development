const express = require('express');
const router = express.Router();
const ItemModel = require('../models/itemModel');

// Simple validation helper
function validateItemPayload(body, { partial = false } = {}) {
  const errors = [];
  if (!partial || body.name !== undefined) {
    if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
      errors.push('name is required and must be a non-empty string');
    }
  }
  if (body.price !== undefined && isNaN(Number(body.price))) {
    errors.push('price must be a number');
  }
  if (body.quantity !== undefined && isNaN(Number(body.quantity))) {
    errors.push('quantity must be a number');
  }
  return errors;
}

// CREATE - POST /api/items
router.post('/', (req, res) => {
  const errors = validateItemPayload(req.body);
  if (errors.length) return res.status(400).json({ success: false, errors });

  try {
    const item = ItemModel.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ ALL - GET /api/items?category=&search=&limit=&offset=
router.get('/', (req, res) => {
  try {
    const { category, search, limit, offset } = req.query;
    const items = ItemModel.findAll({ category, search, limit, offset });
    res.json({ success: true, count: items.length, total: ItemModel.count(), data: items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ ONE - GET /api/items/:id
router.get('/:id', (req, res) => {
  try {
    const item = ItemModel.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, error: 'Item not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE - PUT /api/items/:id (full or partial update)
router.put('/:id', (req, res) => {
  const errors = validateItemPayload(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ success: false, errors });

  try {
    const updated = ItemModel.update(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, error: 'Item not found' });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE - DELETE /api/items/:id
router.delete('/:id', (req, res) => {
  try {
    const removed = ItemModel.remove(req.params.id);
    if (!removed) return res.status(404).json({ success: false, error: 'Item not found' });
    res.json({ success: true, data: removed, message: 'Item deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
