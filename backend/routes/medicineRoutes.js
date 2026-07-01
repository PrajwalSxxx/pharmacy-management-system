const express = require('express');
const medicineController = require('../controllers/medicineController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.get('/search', medicineController.searchMedicines);
router.get('/', medicineController.listMedicines);
router.get('/:id', medicineController.getMedicine);
router.post('/', authorizeRoles('admin'), medicineController.createMedicine);
router.put('/:id', authorizeRoles('admin'), medicineController.updateMedicine);
router.delete('/:id', authorizeRoles('admin'), medicineController.deleteMedicine);

module.exports = router;
