const db = require('../config/db');

async function listCategories() {
  const [rows] = await db.execute('SELECT id, name, description FROM categories ORDER BY name');
  return rows;
}

async function createCategory(data) {
  const [result] = await db.execute(
    'INSERT INTO categories (name, description) VALUES (?, ?)',
    [data.name, data.description || null]
  );
  const [rows] = await db.execute('SELECT id, name, description FROM categories WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function updateCategory(id, data) {
  await db.execute('UPDATE categories SET name = ?, description = ? WHERE id = ?', [data.name, data.description || null, id]);
  const [rows] = await db.execute('SELECT id, name, description FROM categories WHERE id = ?', [id]);
  return rows[0];
}

async function deleteCategory(id) {
  await db.execute('DELETE FROM categories WHERE id = ?', [id]);
}

module.exports = { listCategories, createCategory, updateCategory, deleteCategory };
