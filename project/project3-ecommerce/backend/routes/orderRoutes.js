const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const orderController = require('../controllers/orderController');

const router = express.Router();

router.use(requireAuth);

router.post('/checkout', orderController.checkout);
router.get('/', orderController.myOrders);
router.get('/admin/all', requireRole('admin'), orderController.listAdmin);
router.get('/:id', orderController.getOne);
router.patch('/:id/status', requireRole('admin'), orderController.updateStatus);

module.exports = router;
