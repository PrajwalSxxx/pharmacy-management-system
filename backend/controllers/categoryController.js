const categoryModel = require('../models/categoryModel');

async function listCategories(req, res) {
  res.json({ data: await categoryModel.listCategories() });
}

async function createCategory(req, res) {
  if (!req.body.name) {
    return res.status(400).json({ message: 'Category name is required.' });
  }
  const category = await categoryModel.createCategory(req.body);
  return res.status(201).json({ message: 'Category created.', data: category });
}

async function updateCategory(req, res) {
  if (!req.body.name) {
    return res.status(400).json({ message: 'Category name is required.' });
  }
  const category = await categoryModel.updateCategory(req.params.id, req.body);
  return res.json({ message: 'Category updated.', data: category });
}

async function deleteCategory(req, res) {
  await categoryModel.deleteCategory(req.params.id);
  return res.json({ message: 'Category deleted.' });
}

module.exports = { listCategories, createCategory, updateCategory, deleteCategory };
