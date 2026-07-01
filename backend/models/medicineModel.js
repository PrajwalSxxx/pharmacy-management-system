const db = require('../config/db');

function buildWhere(filters = {}) {
  const where = ['m.is_active = 1'];
  const params = [];

  if (filters.search) {
    const like = `%${filters.search}%`;
    where.push('(m.name LIKE ? OR m.batch_number LIKE ? OR m.manufacturer LIKE ?)');
    params.push(like, like, like);
  }

  if (filters.categoryId) {
    where.push('m.category_id = ?');
    params.push(filters.categoryId);
  }

  if (filters.supplierId) {
    where.push('m.supplier_id = ?');
    params.push(filters.supplierId);
  }

  if (filters.status === 'low') {
    where.push('m.quantity <= m.reorder_level');
  }

  if (filters.status === 'expiring') {
    where.push('m.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)');
  }

  if (filters.status === 'expired') {
    where.push('m.expiry_date < CURDATE()');
  }

  return { where: `WHERE ${where.join(' AND ')}`, params };
}

const medicineSelect = `
  SELECT
    m.id,
    m.category_id AS categoryId,
    c.name AS categoryName,
    m.supplier_id AS supplierId,
    s.name AS supplierName,
    m.name,
    m.batch_number AS batchNumber,
    m.manufacturer,
    CAST(m.purchase_price AS DECIMAL(10,2)) AS purchasePrice,
    CAST(m.selling_price AS DECIMAL(10,2)) AS sellingPrice,
    m.quantity,
    m.unit,
    DATE_FORMAT(m.expiry_date, '%Y-%m-%d') AS expiryDate,
    m.reorder_level AS reorderLevel,
    CASE WHEN m.quantity <= m.reorder_level THEN 1 ELSE 0 END AS isLowStock,
    CASE WHEN m.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END AS isExpiringSoon
  FROM medicines m
  LEFT JOIN categories c ON c.id = m.category_id
  LEFT JOIN suppliers s ON s.id = m.supplier_id
`;

async function listMedicines(filters = {}) {
  const page = Math.max(parseInt(filters.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(filters.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;
  const { where, params } = buildWhere(filters);

  const [countRows] = await db.execute(`SELECT COUNT(*) AS total FROM medicines m ${where}`, params);
  const [rows] = await db.execute(
    `${medicineSelect} ${where} ORDER BY m.name ASC LIMIT ${limit} OFFSET ${offset}`,
    params
  );

  return {
    data: rows,
    pagination: {
      page,
      limit,
      total: countRows[0].total,
      totalPages: Math.max(Math.ceil(countRows[0].total / limit), 1)
    }
  };
}

async function getMedicineById(id) {
  const [rows] = await db.execute(`${medicineSelect} WHERE m.id = ? AND m.is_active = 1 LIMIT 1`, [id]);
  return rows[0];
}

async function createMedicine(data) {
  const [result] = await db.execute(
    `INSERT INTO medicines
     (category_id, supplier_id, name, batch_number, manufacturer, purchase_price, selling_price, quantity, unit, expiry_date, reorder_level)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.category_id || null,
      data.supplier_id || null,
      data.name,
      data.batch_number,
      data.manufacturer,
      data.purchase_price,
      data.selling_price,
      data.quantity,
      data.unit,
      data.expiry_date,
      data.reorder_level
    ]
  );
  return getMedicineById(result.insertId);
}

async function updateMedicine(id, data) {
  await db.execute(
    `UPDATE medicines SET
       category_id = ?, supplier_id = ?, name = ?, batch_number = ?, manufacturer = ?,
       purchase_price = ?, selling_price = ?, quantity = ?, unit = ?, expiry_date = ?, reorder_level = ?
     WHERE id = ? AND is_active = 1`,
    [
      data.category_id || null,
      data.supplier_id || null,
      data.name,
      data.batch_number,
      data.manufacturer,
      data.purchase_price,
      data.selling_price,
      data.quantity,
      data.unit,
      data.expiry_date,
      data.reorder_level,
      id
    ]
  );
  return getMedicineById(id);
}

async function deleteMedicine(id) {
  await db.execute('UPDATE medicines SET is_active = 0 WHERE id = ?', [id]);
}

async function searchMedicines(search = '') {
  const like = `%${search}%`;
  const [rows] = await db.execute(
    `${medicineSelect}
     WHERE m.is_active = 1 AND m.quantity > 0 AND (m.name LIKE ? OR m.batch_number LIKE ?)
     ORDER BY m.name ASC
     LIMIT 12`,
    [like, like]
  );
  return rows;
}

module.exports = { listMedicines, getMedicineById, createMedicine, updateMedicine, deleteMedicine, searchMedicines };
