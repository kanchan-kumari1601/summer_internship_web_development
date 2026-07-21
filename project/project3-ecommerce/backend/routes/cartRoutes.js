const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const cartController = require('../controllers/cartController');

const router = express.Router();

router.use(requireAuth); // every cart route requires a logged-in user

router.get('/', cartController.getCart);

router.post(
  '/items',
  [
    body('productId').isInt().withMessage('productId must be an integer'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('quantity must be a positive integer'),
  ],
  validate,
  cartController.addItem
);

router.patch(
  '/items/:productId',
  [body('quantity').isInt({ min: 0 }).withMessage('quantity must be 0 or greater')],
  validate,
  cartController.updateItem
);

router.delete('/items/:productId', cartController.removeItem);
router.delete('/', cartController.clearCart);

module.exports = router;
