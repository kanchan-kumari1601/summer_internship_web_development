const db = require('../config/database');

const TaskModel = {
  create(userId, { title, description = '', status = 'pending', priority = 'medium', due_date = null }) {
    const stmt = db.prepare(`
      INSERT INTO tasks (user_id, title, description, status, priority, due_date)
      VALUES (@user_id, @title, @description, @status, @priority, @due_date)
    `);
    const info = stmt.run({
      user_id: userId,
      title,
      description,
      status,
      priority,
      due_date
    });
    return this.findById(info.lastInsertRowid, userId);
  },

  // Scoped to the owning user; admins can pass includeAll to see everything
  findAll(userId, { status, priority, search, limit = 50, offset = 0, includeAll = false } = {}) {
    let query = 'SELECT * FROM tasks WHERE 1=1';
    const params = {};

    if (!includeAll) {
      query += ' AND user_id = @user_id';
      params.user_id = userId;
    }
    if (status) {
      query += ' AND status = @status';
      params.status = status;
    }
    if (priority) {
      query += ' AND priority = @priority';
      params.priority = priority;
    }
    if (search) {
      query += ' AND (title LIKE @search OR description LIKE @search)';
      params.search = `%${search}%`;
    }

    query += ' ORDER BY id DESC LIMIT @limit OFFSET @offset';
    params.limit = Number(limit);
    params.offset = Number(offset);

    return db.prepare(query).all(params);
  },

  findById(id, userId = null) {
    if (userId === null) {
      return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    }
    return db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, userId);
  },

  count(userId, { includeAll = false } = {}) {
    if (includeAll) {
      return db.prepare('SELECT COUNT(*) AS total FROM tasks').get().total;
    }
    return db.prepare('SELECT COUNT(*) AS total FROM tasks WHERE user_id = ?').get(userId).total;
  },

  update(id, userId, fields, { includeAll = false } = {}) {
    const existing = includeAll ? this.findById(id) : this.findById(id, userId);
    if (!existing) return null;

    const merged = { ...existing, ...fields };
    const stmt = db.prepare(`
      UPDATE tasks
      SET title = @title,
          description = @description,
          status = @status,
          priority = @priority,
          due_date = @due_date,
          updated_at = datetime('now')
      WHERE id = @id
    `);
    stmt.run({
      title: merged.title,
      description: merged.description,
      status: merged.status,
      priority: merged.priority,
      due_date: merged.due_date,
      id
    });
    return includeAll ? this.findById(id) : this.findById(id, userId);
  },

  remove(id, userId, { includeAll = false } = {}) {
    const existing = includeAll ? this.findById(id) : this.findById(id, userId);
    if (!existing) return null;
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    return existing;
  }
};

module.exports = TaskModel;
