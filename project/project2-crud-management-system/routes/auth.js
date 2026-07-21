const express = require('express');
const router = express.Router();
const UserModel = require('../models/userModel');
const { verifyPassword, signToken } = require('../utils/auth');
const { requireAuth } = require('../middleware/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// REGISTER - POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push('name is required');
  }
  if (!email || !EMAIL_RE.test(email)) {
    errors.push('a valid email is required');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('password is required and must be at least 6 characters');
  }
  if (errors.length) return res.status(400).json({ success: false, errors });

  if (UserModel.findByEmail(email)) {
    return res.status(409).json({ success: false, error: 'An account with this email already exists' });
  }

  try {
    const user = UserModel.create({ name, email, password });
    const token = signToken({ sub: user.id, email: user.email, role: user.role });
    res.status(201).json({ success: true, data: { user, token } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// LOGIN - POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'email and password are required' });
  }

  const record = UserModel.findByEmailWithCredentials(email);
  if (!record || !verifyPassword(password, record.password_hash, record.password_salt)) {
    return res.status(401).json({ success: false, error: 'Invalid email or password' });
  }

  const user = UserModel.findById(record.id);
  const token = signToken({ sub: user.id, email: user.email, role: user.role });
  res.json({ success: true, data: { user, token } });
});

// CURRENT USER - GET /api/auth/me  (requires a valid token)
router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: req.user });
});

module.exports = router;
