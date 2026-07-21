const express = require('express');
const router = express.Router();
const TaskModel = require('../models/taskModel');
const { requireAuth } = require('../middleware/auth');

// Every route in this file requires a valid logged-in user
router.use(requireAuth);

const VALID_STATUS = ['pending', 'in_progress', 'completed'];
const VALID_PRIORITY = ['low', 'medium', 'high'];

function validateTaskPayload(body, { partial = false } = {}) {
  const errors = [];
  if (!partial || body.title !== undefined) {
    if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
      errors.push('title is required and must be a non-empty string');
    }
  }
  if (body.status !== undefined && !VALID_STATUS.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_STATUS.join(', ')}`);
  }
  if (body.priority !== undefined && !VALID_PRIORITY.includes(body.priority)) {
    errors.push(`priority must be one of: ${VALID_PRIORITY.join(', ')}`);
  }
  return errors;
}

// Admins can see every user's tasks via ?all=true; regular users always see only their own
function scopeOptions(req) {
  const wantsAll = req.query.all === 'true';
  return { includeAll: wantsAll && req.user.role === 'admin' };
}

// CREATE - POST /api/tasks
router.post('/', (req, res) => {
  const errors = validateTaskPayload(req.body);
  if (errors.length) return res.status(400).json({ success: false, errors });

  try {
    const task = TaskModel.create(req.user.id, req.body);
    res.status(201).json({ success: true, data: task });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ ALL - GET /api/tasks?status=&priority=&search=&limit=&offset=&all=true(admin only)
router.get('/', (req, res) => {
  try {
    const { status, priority, search, limit, offset } = req.query;
    const options = { status, priority, search, limit, offset, ...scopeOptions(req) };
    const tasks = TaskModel.findAll(req.user.id, options);
    const total = TaskModel.count(req.user.id, scopeOptions(req));
    res.json({ success: true, count: tasks.length, total, data: tasks });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ ONE - GET /api/tasks/:id
router.get('/:id', (req, res) => {
  try {
    const { includeAll } = scopeOptions(req);
    const task = includeAll
      ? TaskModel.findById(req.params.id)
      : TaskModel.findById(req.params.id, req.user.id);
    if (!task) return res.status(404).json({ success: false, error: 'Task not found' });
    res.json({ success: true, data: task });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE - PUT /api/tasks/:id
router.put('/:id', (req, res) => {
  const errors = validateTaskPayload(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ success: false, errors });

  try {
    const updated = TaskModel.update(req.params.id, req.user.id, req.body, scopeOptions(req));
    if (!updated) return res.status(404).json({ success: false, error: 'Task not found' });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE - DELETE /api/tasks/:id
router.delete('/:id', (req, res) => {
  try {
    const removed = TaskModel.remove(req.params.id, req.user.id, scopeOptions(req));
    if (!removed) return res.status(404).json({ success: false, error: 'Task not found' });
    res.json({ success: true, data: removed, message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
