const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('admin'));
router.get('/sales', reportController.salesReport);
router.get('/stock', reportController.stockReport);
router.get('/low-expiry', reportController.lowExpiryReport);
router.get('/top-selling', reportController.topSellingReport);

module.exports = router;
