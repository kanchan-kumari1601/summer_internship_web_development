const db = require('./database');

const ProductModel = {
  // Public listing: only active products, optional category/search filter.
  findAll({ category, search } = {}) {
    let query = `SELECT * FROM products WHERE is_active = 1`;
    const params = [];
    if (category) {
      query += ` AND category = ?`;
      params.push(category);
    }
    if (search) {
      query += ` AND (name LIKE ? OR description LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }
    query += ` ORDER BY created_at DESC`;
    return db.prepare(query).all(...params);
  },

  // Admin listing: includes inactive/delisted products too.
  findAllAdmin() {
    return db.prepare(`SELECT * FROM products ORDER BY created_at DESC`).all();
  },

  findById(id) {
    return db.prepare(`SELECT * FROM products WHERE id = ?`).get(id);
  },

  create({ name, description = '', price, imageUrl = '', category = 'general', stock = 0 }) {
    const info = db
      .prepare(
        `INSERT INTO products (name, description, price, image_url, category, stock) VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(name, description, price, imageUrl, category, stock);
    return ProductModel.findById(info.lastInsertRowid);
  },

  update(id, fields) {
    const allowed = ['name', 'description', 'price', 'image_url', 'category', 'stock', 'is_active'];
    const keys = Object.keys(fields).filter((k) => allowed.includes(k));
    if (keys.length === 0) return ProductModel.findById(id);
    const setClause = keys.map((k) => `${k} = ?`).join(', ');
    const values = keys.map((k) => fields[k]);
    db.prepare(`UPDATE products SET ${setClause} WHERE id = ?`).run(...values, id);
    return ProductModel.findById(id);
  },

  delete(id) {
    db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
  },

  decrementStock(id, quantity) {
    db.prepare(`UPDATE products SET stock = stock - ? WHERE id = ?`).run(quantity, id);
  },
};

module.exports = ProductModel;
