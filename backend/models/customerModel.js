const db = require('../config/db');

const customerSelect = `
  SELECT id, name, phone, email, address, created_at AS createdAt
  FROM customers
`;

async function listCustomers({ search = '', limit } = {}) {
  const like = `%${search}%`;
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 100);
  const [rows] = await db.execute(
    `${customerSelect}
     WHERE is_active = 1 AND (name LIKE ? OR phone LIKE ? OR email LIKE ?)
     ORDER BY name ASC
     LIMIT ${safeLimit}`,
    [like, like, like]
  );
  return rows;
}

async function getCustomerById(id) {
  const [rows] = await db.execute(`${customerSelect} WHERE id = ? AND is_active = 1 LIMIT 1`, [id]);
  return rows[0];
}

async function createCustomer(data) {
  const [result] = await db.execute(
    'INSERT INTO customers (name, phone, email, address) VALUES (?, ?, ?, ?)',
    [data.name, data.phone, data.email || null, data.address || null]
  );
  return getCustomerById(result.insertId);
}

async function updateCustomer(id, data) {
  await db.execute(
    'UPDATE customers SET name = ?, phone = ?, email = ?, address = ? WHERE id = ? AND is_active = 1',
    [data.name, data.phone, data.email || null, data.address || null, id]
  );
  return getCustomerById(id);
}

async function deleteCustomer(id) {
  await db.execute('UPDATE customers SET is_active = 0 WHERE id = ?', [id]);
}

async function getPurchaseHistory(customerId) {
  const [sales] = await db.execute(
    `SELECT id, invoice_number AS invoiceNumber, subtotal, discount_amount AS discountAmount,
            gst_amount AS gstAmount, grand_total AS grandTotal, payment_method AS paymentMethod, sale_date AS saleDate
     FROM sales
     WHERE customer_id = ?
     ORDER BY sale_date DESC`,
    [customerId]
  );

  const [prescriptions] = await db.execute(
    `SELECT id, doctor_name AS doctorName, medicines_prescribed AS medicinesPrescribed,
            DATE_FORMAT(prescription_date, '%Y-%m-%d') AS prescriptionDate, notes
     FROM prescriptions
     WHERE customer_id = ?
     ORDER BY prescription_date DESC`,
    [customerId]
  );

  return { sales, prescriptions };
}

async function addPrescription(customerId, data) {
  const [result] = await db.execute(
    `INSERT INTO prescriptions (customer_id, doctor_name, medicines_prescribed, prescription_date, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [customerId, data.doctor_name, data.medicines_prescribed, data.prescription_date, data.notes || null]
  );
  const [rows] = await db.execute(
    `SELECT id, doctor_name AS doctorName, medicines_prescribed AS medicinesPrescribed,
            DATE_FORMAT(prescription_date, '%Y-%m-%d') AS prescriptionDate, notes
     FROM prescriptions WHERE id = ?`,
    [result.insertId]
  );
  return rows[0];
}

module.exports = {
  listCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getPurchaseHistory,
  addPrescription
};
