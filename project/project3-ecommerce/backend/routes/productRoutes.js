const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const productController = require('../controllers/productController');

const router = express.Router();

const productRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('description').optional().isLength({ max: 2000 }),
  body('category').optional().trim().isLength({ max: 50 }),
];

// --- Public ---
router.get('/', productController.list); // ?category=&search=
router.get('/:id', productController.getOne);

// --- Admin only ---
router.get('/admin/all', requireAuth, requireRole('admin'), productController.listAdmin);
router.post('/', requireAuth, requireRole('admin'), productRules, validate, productController.create);
router.patch('/:id', requireAuth, requireRole('admin'), productController.update);
router.delete('/:id', requireAuth, requireRole('admin'), productController.remove);

module.exports = router;
