const db = require('./database');

const UserModel = {
  create({ name, email, passwordHash, role = 'user' }) {
    const stmt = db.prepare(
      `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)`
    );
    const info = stmt.run(name, email.toLowerCase(), passwordHash, role);
    return UserModel.findById(info.lastInsertRowid);
  },

  findByEmail(email) {
    return db
      .prepare(`SELECT * FROM users WHERE email = ?`)
      .get(email.toLowerCase());
  },

  findById(id) {
    return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id);
  },

  toPublic(user) {
    if (!user) return null;
    const { password_hash, ...publicUser } = user;
    return publicUser;
  },

  // --- refresh token helpers ---
  saveRefreshToken({ userId, token, expiresAt }) {
    db.prepare(
      `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)`
    ).run(userId, token, expiresAt);
  },

  findRefreshToken(token) {
    return db
      .prepare(`SELECT * FROM refresh_tokens WHERE token = ?`)
      .get(token);
  },

  deleteRefreshToken(token) {
    db.prepare(`DELETE FROM refresh_tokens WHERE token = ?`).run(token);
  },

  deleteAllRefreshTokensForUser(userId) {
    db.prepare(`DELETE FROM refresh_tokens WHERE user_id = ?`).run(userId);
  },
};

module.exports = UserModel;
