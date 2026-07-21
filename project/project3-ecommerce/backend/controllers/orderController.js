const CartModel = require('../db/cartModel');
const ProductModel = require('../db/productModel');
const OrderModel = require('../db/orderModel');

// Checkout: turns the user's cart into an order. Re-validates stock at the
// moment of purchase (not just when items were added to the cart) to avoid
// overselling if stock changed in between.
function checkout(req, res) {
  const cartItems = CartModel.findByUser(req.user.id);
  if (cartItems.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty' });
  }

  for (const item of cartItems) {
    if (!item.is_active) {
      return res.status(409).json({ error: `${item.name} is no longer available` });
    }
    if (item.quantity > item.stock) {
      return res.status(409).json({ error: `Only ${item.stock} left of ${item.name}` });
    }
  }

  const orderItems = cartItems.map((i) => ({
    productId: i.product_id,
    name: i.name,
    price: i.price,
    quantity: i.quantity,
  }));
  const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const order = OrderModel.createWithItems({
    userId: req.user.id,
    items: orderItems,
    total: Math.round(total * 100) / 100,
  });

  for (const item of cartItems) {
    ProductModel.decrementStock(item.product_id, item.quantity);
  }
  CartModel.clear(req.user.id);

  res.status(201).json({ order });
}

function myOrders(req, res) {
  res.json({ orders: OrderModel.findByUser(req.user.id) });
}

function getOne(req, res) {
  const order = OrderModel.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const isOwner = order.user_id === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) return res.status(403).json({ error: 'Insufficient permissions' });
  res.json({ order });
}

// --- Admin ---

function listAdmin(req, res) {
  res.json({ orders: OrderModel.findAllAdmin() });
}

const VALID_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

function updateStatus(req, res) {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) {
    return res.status(422).json({ error: `Status must be one of: ${VALID_STATUSES.join(', ')}` });
  }
  const order = OrderModel.findById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: OrderModel.updateStatus(req.params.id, status) });
}

module.exports = { checkout, myOrders, getOne, listAdmin, updateStatus };
