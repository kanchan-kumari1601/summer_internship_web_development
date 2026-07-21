const db = require('./database');

const CartModel = {
  // Returns cart rows joined with live product data (name/price/stock),
  // so the frontend always shows current prices, not stale copies.
  findByUser(userId) {
    return db
      .prepare(
        `SELECT c.id, c.quantity, c.product_id,
                p.name, p.price, p.image_url, p.stock, p.is_active
         FROM cart_items c
         JOIN products p ON p.id = c.product_id
         WHERE c.user_id = ?
         ORDER BY c.created_at ASC`
      )
      .all(userId);
  },

  findItem(userId, productId) {
    return db
      .prepare(`SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?`)
      .get(userId, productId);
  },

  upsertItem(userId, productId, quantity) {
    const existing = CartModel.findItem(userId, productId);
    if (existing) {
      db.prepare(`UPDATE cart_items SET quantity = ? WHERE id = ?`).run(quantity, existing.id);
    } else {
      db.prepare(`INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)`).run(
        userId,
        productId,
        quantity
      );
    }
    return CartModel.findItem(userId, productId);
  },

  removeItem(userId, productId) {
    db.prepare(`DELETE FROM cart_items WHERE user_id = ? AND product_id = ?`).run(userId, productId);
  },

  clear(userId) {
    db.prepare(`DELETE FROM cart_items WHERE user_id = ?`).run(userId);
  },
};

module.exports = CartModel;
