const ProductModel = require('../db/productModel');

function list(req, res) {
  const { category, search } = req.query;
  const products = ProductModel.findAll({ category, search });
  res.json({ products });
}

function getOne(req, res) {
  const product = ProductModel.findById(req.params.id);
  if (!product || !product.is_active) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json({ product });
}

// --- Admin ---

function listAdmin(req, res) {
  res.json({ products: ProductModel.findAllAdmin() });
}

function create(req, res) {
  const { name, description, price, imageUrl, category, stock } = req.body;
  const product = ProductModel.create({ name, description, price, imageUrl, category, stock });
  res.status(201).json({ product });
}

function update(req, res) {
  const product = ProductModel.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const { name, description, price, imageUrl, category, stock, isActive } = req.body;
  const fields = {};
  if (name !== undefined) fields.name = name;
  if (description !== undefined) fields.description = description;
  if (price !== undefined) fields.price = price;
  if (imageUrl !== undefined) fields.image_url = imageUrl;
  if (category !== undefined) fields.category = category;
  if (stock !== undefined) fields.stock = stock;
  if (isActive !== undefined) fields.is_active = isActive ? 1 : 0;

  const updated = ProductModel.update(req.params.id, fields);
  res.json({ product: updated });
}

function remove(req, res) {
  const product = ProductModel.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  ProductModel.delete(req.params.id);
  res.status(204).send();
}

module.exports = { list, getOne, listAdmin, create, update, remove };
