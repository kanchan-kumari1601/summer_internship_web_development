const { products } = require('../data/store');
const { sendJSON } = require('../lib/http-utils');

let productIdSeq = products.length + 1;

function register(router) {
  // GET /api/products?search=tent&category=Shelter&sort=price-asc
  router.get('/api/products', (req, res, params, query) => {
    let result = products;

    if (query.search) {
      const term = query.search.toLowerCase();
      result = result.filter(p => p.name.toLowerCase().includes(term));
    }
    if (query.category) {
      result = result.filter(p => p.category.toLowerCase() === query.category.toLowerCase());
    }
    if (query.sort === 'price-asc') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (query.sort === 'price-desc') {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    sendJSON(res, 200, { count: result.length, products: result });
  });

  router.get('/api/products/:id', (req, res, params) => {
    const product = products.find(p => p.id === Number(params.id));
    if (!product) return sendJSON(res, 404, { error: `No product with id ${params.id}` });
    sendJSON(res, 200, product);
  });

  router.post('/api/products', (req, res) => {
    const { name, category, price } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return sendJSON(res, 400, { error: '"name" is required and must be a non-empty string' });
    }
    if (!category || typeof category !== 'string' || !category.trim()) {
      return sendJSON(res, 400, { error: '"category" is required and must be a non-empty string' });
    }
    if (typeof price !== 'number' || Number.isNaN(price) || price < 0) {
      return sendJSON(res, 400, { error: '"price" is required and must be a non-negative number' });
    }

    const product = { id: productIdSeq++, name: name.trim(), category: category.trim(), price };
    products.push(product);
    sendJSON(res, 201, product);
  });
}

module.exports = { register };
