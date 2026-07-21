const db = require('../config/database');

const UserModel = {
  create({ name, email }) {
    const stmt = db.prepare(`
      INSERT INTO users (name, email) VALUES (@name, @email)
    `);
    const info = stmt.run({ name, email });
    return this.findById(info.lastInsertRowid);
  },

  findAll({ limit = 50, offset = 0 } = {}) {
    return db
      .prepare('SELECT * FROM users ORDER BY id DESC LIMIT ? OFFSET ?')
      .all(Number(limit), Number(offset));
  },

  findById(id) {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  },

  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  update(id, fields) {
    const existing = this.findById(id);
    if (!existing) return null;

    const merged = { ...existing, ...fields };
    const stmt = db.prepare(`
      UPDATE users
      SET name = @name,
          email = @email,
          updated_at = datetime('now')
      WHERE id = @id
    `);
    stmt.run({ name: merged.name, email: merged.email, id });
    return this.findById(id);
  },

  remove(id) {
    const existing = this.findById(id);
    if (!existing) return null;
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return existing;
  }
};

module.exports = UserModel;
