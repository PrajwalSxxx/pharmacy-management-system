const express = require('express');
const saleController = require('../controllers/saleController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.get('/', saleController.listSales);
router.get('/:id', saleController.getSale);
router.post('/', saleController.createSale);

module.exports = router;
