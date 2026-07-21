const db = require('../config/database');
const { hashPassword } = require('../utils/auth');

// Fields safe to send back to the client (never the password hash/salt)
const PUBLIC_FIELDS = 'id, name, email, role, created_at, updated_at';

const UserModel = {
  create({ name, email, password, role = 'user' }) {
    const { hash, salt } = hashPassword(password);
    const stmt = db.prepare(`
      INSERT INTO users (name, email, password_hash, password_salt, role)
      VALUES (@name, @email, @password_hash, @password_salt, @role)
    `);
    const info = stmt.run({
      name,
      email,
      password_hash: hash,
      password_salt: salt,
      role
    });
    return this.findById(info.lastInsertRowid);
  },

  findById(id) {
    return db.prepare(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`).get(id);
  },

  // Includes password_hash/salt — only for use during login verification
  findByEmailWithCredentials(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  findByEmail(email) {
    return db.prepare(`SELECT ${PUBLIC_FIELDS} FROM users WHERE email = ?`).get(email);
  },

  findAll({ limit = 50, offset = 0 } = {}) {
    return db
      .prepare(`SELECT ${PUBLIC_FIELDS} FROM users ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(Number(limit), Number(offset));
  },

  update(id, fields) {
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!existing) return null;

    const merged = { ...existing, ...fields };
    const stmt = db.prepare(`
      UPDATE users
      SET name = @name,
          email = @email,
          role = @role,
          updated_at = datetime('now')
      WHERE id = @id
    `);
    stmt.run({ name: merged.name, email: merged.email, role: merged.role, id });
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
