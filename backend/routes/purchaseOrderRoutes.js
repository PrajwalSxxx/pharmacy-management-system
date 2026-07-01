const express = require('express');
const purchaseOrderController = require('../controllers/purchaseOrderController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('admin'));
router.get('/', purchaseOrderController.listPurchaseOrders);
router.get('/:id', purchaseOrderController.getPurchaseOrder);
router.post('/', purchaseOrderController.createPurchaseOrder);
router.patch('/:id/receive', purchaseOrderController.receivePurchaseOrder);

module.exports = router;
