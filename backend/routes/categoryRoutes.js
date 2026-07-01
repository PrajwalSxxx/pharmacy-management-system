const express = require('express');
const categoryController = require('../controllers/categoryController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.get('/', categoryController.listCategories);
router.post('/', authorizeRoles('admin'), categoryController.createCategory);
router.put('/:id', authorizeRoles('admin'), categoryController.updateCategory);
router.delete('/:id', authorizeRoles('admin'), categoryController.deleteCategory);

module.exports = router;
