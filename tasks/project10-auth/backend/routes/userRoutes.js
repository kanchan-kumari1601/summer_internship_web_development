const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const UserModel = require('../db/userModel');

const router = express.Router();

// Any authenticated user can view their own profile.
router.get('/profile', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Any authenticated user can update their own name.
router.patch(
  '/profile',
  requireAuth,
  [body('name').trim().notEmpty().isLength({ max: 100 })],
  validate,
  (req, res) => {
    const db = require('../db/database');
    db.prepare(`UPDATE users SET name = ? WHERE id = ?`).run(req.body.name, req.user.id);
    const updated = UserModel.findById(req.user.id);
    res.json({ user: UserModel.toPublic(updated) });
  }
);

// Example admin-only route showing role-based access control.
router.get('/', requireAuth, requireRole('admin'), (req, res) => {
  const db = require('../db/database');
  const users = db.prepare(`SELECT id, name, email, role, created_at FROM users`).all();
  res.json({ users });
});

module.exports = router;
