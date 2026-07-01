const db = require('../config/db');

const supplierSelect = `
  SELECT id, name, contact_person AS contactPerson, phone, email, address, medicines_supplied AS medicinesSupplied, created_at AS createdAt
  FROM suppliers
`;

async function listSuppliers(search = '') {
  const like = `%${search}%`;
  const [rows] = await db.execute(
    `${supplierSelect}
     WHERE is_active = 1 AND (name LIKE ? OR contact_person LIKE ? OR phone LIKE ? OR medicines_supplied LIKE ?)
     ORDER BY name`,
    [like, like, like, like]
  );
  return rows;
}

async function getSupplierById(id) {
  const [rows] = await db.execute(`${supplierSelect} WHERE id = ? AND is_active = 1 LIMIT 1`, [id]);
  return rows[0];
}

async function createSupplier(data) {
  const [result] = await db.execute(
    `INSERT INTO suppliers (name, contact_person, phone, email, address, medicines_supplied)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.name, data.contact_person || null, data.phone, data.email || null, data.address || null, data.medicines_supplied || null]
  );
  return getSupplierById(result.insertId);
}

async function updateSupplier(id, data) {
  await db.execute(
    `UPDATE suppliers SET name = ?, contact_person = ?, phone = ?, email = ?, address = ?, medicines_supplied = ?
     WHERE id = ? AND is_active = 1`,
    [data.name, data.contact_person || null, data.phone, data.email || null, data.address || null, data.medicines_supplied || null, id]
  );
  return getSupplierById(id);
}

async function deleteSupplier(id) {
  await db.execute('UPDATE suppliers SET is_active = 0 WHERE id = ?', [id]);
}

module.exports = { listSuppliers, getSupplierById, createSupplier, updateSupplier, deleteSupplier };
