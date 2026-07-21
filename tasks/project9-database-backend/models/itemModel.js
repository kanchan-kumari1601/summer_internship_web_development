const db = require('../config/database');

const ItemModel = {
  // CREATE
  create({ name, description = '', category = '', price = 0, quantity = 0 }) {
    const stmt = db.prepare(`
      INSERT INTO items (name, description, category, price, quantity)
      VALUES (@name, @description, @category, @price, @quantity)
    `);
    const info = stmt.run({ name, description, category, price, quantity });
    return this.findById(info.lastInsertRowid);
  },

  // READ (all, with optional filtering/search/pagination)
  findAll({ category, search, limit = 50, offset = 0 } = {}) {
    let query = 'SELECT * FROM items WHERE 1=1';
    const params = {};

    if (category) {
      query += ' AND category = @category';
      params.category = category;
    }
    if (search) {
      query += ' AND (name LIKE @search OR description LIKE @search)';
      params.search = `%${search}%`;
    }

    query += ' ORDER BY id DESC LIMIT @limit OFFSET @offset';
    params.limit = Number(limit);
    params.offset = Number(offset);

    return db.prepare(query).all(params);
  },

  // READ (single)
  findById(id) {
    return db.prepare('SELECT * FROM items WHERE id = ?').get(id);
  },

  count() {
    return db.prepare('SELECT COUNT(*) AS total FROM items').get().total;
  },

  // UPDATE (partial update supported)
  update(id, fields) {
    const existing = this.findById(id);
    if (!existing) return null;

    const merged = { ...existing, ...fields };
    const stmt = db.prepare(`
      UPDATE items
      SET name = @name,
          description = @description,
          category = @category,
          price = @price,
          quantity = @quantity,
          updated_at = datetime('now')
      WHERE id = @id
    `);
    stmt.run({
      name: merged.name,
      description: merged.description,
      category: merged.category,
      price: merged.price,
      quantity: merged.quantity,
      id
    });
    return this.findById(id);
  },

  // DELETE
  remove(id) {
    const existing = this.findById(id);
    if (!existing) return null;
    db.prepare('DELETE FROM items WHERE id = ?').run(id);
    return existing;
  }
};

module.exports = ItemModel;
