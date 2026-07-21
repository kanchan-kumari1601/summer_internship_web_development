const express = require('express');
const router = express.Router();
const UserModel = require('../models/userModel');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateUserPayload(body, { partial = false } = {}) {
  const errors = [];
  if (!partial || body.name !== undefined) {
    if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
      errors.push('name is required and must be a non-empty string');
    }
  }
  if (!partial || body.email !== undefined) {
    if (!body.email || !EMAIL_RE.test(body.email)) {
      errors.push('a valid email is required');
    }
  }
  return errors;
}

// CREATE - POST /api/users
router.post('/', (req, res) => {
  const errors = validateUserPayload(req.body);
  if (errors.length) return res.status(400).json({ success: false, errors });

  if (UserModel.findByEmail(req.body.email)) {
    return res.status(409).json({ success: false, error: 'Email already in use' });
  }

  try {
    const user = UserModel.create(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ ALL - GET /api/users?limit=&offset=
router.get('/', (req, res) => {
  try {
    const { limit, offset } = req.query;
    const users = UserModel.findAll({ limit, offset });
    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ ONE - GET /api/users/:id
router.get('/:id', (req, res) => {
  try {
    const user = UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE - PUT /api/users/:id
router.put('/:id', (req, res) => {
  const errors = validateUserPayload(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ success: false, errors });

  try {
    const updated = UserModel.update(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE - DELETE /api/users/:id
router.delete('/:id', (req, res) => {
  try {
    const removed = UserModel.remove(req.params.id);
    if (!removed) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, data: removed, message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
