const CartModel = require('../db/cartModel');
const ProductModel = require('../db/productModel');

function getCart(req, res) {
  const items = CartModel.findByUser(req.user.id);
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  res.json({ items, total: Math.round(total * 100) / 100 });
}

function addItem(req, res) {
  const { productId, quantity = 1 } = req.body;
  const product = ProductModel.findById(productId);

  if (!product || !product.is_active) {
    return res.status(404).json({ error: 'Product not found' });
  }
  if (quantity < 1) {
    return res.status(422).json({ error: 'Quantity must be at least 1' });
  }
  if (quantity > product.stock) {
    return res.status(409).json({ error: `Only ${product.stock} left in stock` });
  }

  const item = CartModel.upsertItem(req.user.id, productId, quantity);
  res.status(201).json({ item });
}

function updateItem(req, res) {
  const { quantity } = req.body;
  const product = ProductModel.findById(req.params.productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  if (quantity < 1) {
    CartModel.removeItem(req.user.id, req.params.productId);
    return res.status(204).send();
  }
  if (quantity > product.stock) {
    return res.status(409).json({ error: `Only ${product.stock} left in stock` });
  }

  const item = CartModel.upsertItem(req.user.id, req.params.productId, quantity);
  res.json({ item });
}

function removeItem(req, res) {
  CartModel.removeItem(req.user.id, req.params.productId);
  res.status(204).send();
}

function clearCart(req, res) {
  CartModel.clear(req.user.id);
  res.status(204).send();
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
