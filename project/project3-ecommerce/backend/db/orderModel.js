const db = require('./database');

const OrderModel = {
  // Creates an order + its line items in a single transaction so we never
  // end up with an order that has no items (or vice versa) on failure.
  createWithItems({ userId, items, total }) {
    const createOrder = db.prepare(
      `INSERT INTO orders (user_id, status, total) VALUES (?, 'pending', ?)`
    );
    const createItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, name, price, quantity) VALUES (?, ?, ?, ?, ?)`
    );

    const tx = db.transaction((userId, items, total) => {
      const orderInfo = createOrder.run(userId, total);
      const orderId = orderInfo.lastInsertRowid;
      for (const item of items) {
        createItem.run(orderId, item.productId, item.name, item.price, item.quantity);
      }
      return orderId;
    });

    const orderId = tx(userId, items, total);
    return OrderModel.findById(orderId);
  },

  findById(id) {
    const order = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id);
    if (!order) return null;
    order.items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(id);
    return order;
  },

  findByUser(userId) {
    const orders = db
      .prepare(`SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC`)
      .all(userId);
    for (const order of orders) {
      order.items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(order.id);
    }
    return orders;
  },

  // Admin: all orders across all users, with the customer's name/email attached.
  findAllAdmin() {
    const orders = db
      .prepare(
        `SELECT o.*, u.name AS customer_name, u.email AS customer_email
         FROM orders o JOIN users u ON u.id = o.user_id
         ORDER BY o.created_at DESC`
      )
      .all();
    for (const order of orders) {
      order.items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(order.id);
    }
    return orders;
  },

  updateStatus(id, status) {
    db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).run(status, id);
    return OrderModel.findById(id);
  },
};

module.exports = OrderModel;
