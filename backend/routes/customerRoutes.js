const express = require('express');
const customerController = require('../controllers/customerController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.get('/', customerController.listCustomers);
router.get('/:id', customerController.getCustomer);
router.get('/:id/history', customerController.purchaseHistory);
router.post('/', authorizeRoles('admin'), customerController.createCustomer);
router.put('/:id', authorizeRoles('admin'), customerController.updateCustomer);
router.delete('/:id', authorizeRoles('admin'), customerController.deleteCustomer);
router.post('/:id/prescriptions', authorizeRoles('admin'), customerController.addPrescription);

module.exports = router;
