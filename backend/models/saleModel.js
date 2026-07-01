const db = require('../config/db');

function generateInvoiceNumber() {
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const random = Math.floor(Math.random() * 900 + 100);
  return `INV-${stamp}-${random}`;
}

async function resolveCustomerName(connection, customerId, fallbackName) {
  if (!customerId) return fallbackName || 'Walk-in Customer';
  const [rows] = await connection.execute('SELECT name FROM customers WHERE id = ? AND is_active = 1', [customerId]);
  return rows[0]?.name || fallbackName || 'Walk-in Customer';
}

async function createSale(data, userId) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const items = data.items || [];
    const saleItems = [];
    let subtotal = 0;

    for (const item of items) {
      const medicineId = item.medicine_id || item.medicineId || item.id;
      const quantity = parseInt(item.quantity, 10);

      const [rows] = await connection.execute(
        'SELECT id, name, quantity, selling_price FROM medicines WHERE id = ? AND is_active = 1 FOR UPDATE',
        [medicineId]
      );
      const medicine = rows[0];

      if (!medicine) {
        const error = new Error('One or more medicines were not found.');
        error.status = 400;
        throw error;
      }

      if (quantity <= 0 || Number.isNaN(quantity)) {
        const error = new Error(`Invalid quantity for ${medicine.name}.`);
        error.status = 400;
        throw error;
      }

      if (medicine.quantity < quantity) {
        const error = new Error(`Insufficient stock for ${medicine.name}. Available: ${medicine.quantity}`);
        error.status = 400;
        throw error;
      }

      const unitPrice = Number(medicine.selling_price);
      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;
      saleItems.push({ medicineId, quantity, unitPrice, lineTotal });

      await connection.execute('UPDATE medicines SET quantity = quantity - ? WHERE id = ?', [quantity, medicineId]);
    }

    const discountValue = data.discount_amount ?? data.discountAmount ?? data.discount ?? 0;
    const discountAmount = Math.min(Math.max(Number(discountValue), 0), subtotal);
    const taxableAmount = subtotal - discountAmount;
    const gstRate = Math.max(Number(data.gst_rate ?? data.gstRate ?? 5), 0);
    const gstAmount = taxableAmount * (gstRate / 100);
    const grandTotal = taxableAmount + gstAmount;
    const customerId = data.customer_id || data.customerId || null;
    const customerName = await resolveCustomerName(connection, customerId, data.customer_name || data.customerName);
    const invoiceNumber = generateInvoiceNumber();
    const paymentMethod = data.payment_method || data.paymentMethod || 'cash';

    const [saleResult] = await connection.execute(
      `INSERT INTO sales
       (invoice_number, customer_id, customer_name, subtotal, discount_amount, gst_amount, grand_total, payment_method, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [invoiceNumber, customerId, customerName, subtotal, discountAmount, gstAmount, grandTotal, paymentMethod, userId]
    );

    for (const saleItem of saleItems) {
      await connection.execute(
        `INSERT INTO sale_items (sale_id, medicine_id, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?)`,
        [saleResult.insertId, saleItem.medicineId, saleItem.quantity, saleItem.unitPrice, saleItem.lineTotal]
      );
    }

    await connection.commit();
    return getSaleById(saleResult.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getSaleById(id) {
  const [sales] = await db.execute(
    `SELECT s.id, s.invoice_number AS invoiceNumber, s.customer_id AS customerId, s.customer_name AS customerName,
            s.subtotal, s.discount_amount AS discountAmount, s.gst_amount AS gstAmount, s.grand_total AS grandTotal,
            s.payment_method AS paymentMethod, s.sale_date AS saleDate, u.full_name AS cashierName
     FROM sales s
     LEFT JOIN users u ON u.id = s.created_by
     WHERE s.id = ?`,
    [id]
  );

  if (!sales[0]) return null;

  const [items] = await db.execute(
    `SELECT si.id, si.medicine_id AS medicineId, m.name AS medicineName, si.quantity, si.unit_price AS unitPrice, si.line_total AS lineTotal
     FROM sale_items si
     JOIN medicines m ON m.id = si.medicine_id
     WHERE si.sale_id = ?
     ORDER BY si.id`,
    [id]
  );

  return { ...sales[0], items };
}

async function listSales({ startDate, endDate, customerId, limit = 100 } = {}) {
  const where = [];
  const params = [];

  if (startDate) {
    where.push('DATE(s.sale_date) >= ?');
    params.push(startDate);
  }
  if (endDate) {
    where.push('DATE(s.sale_date) <= ?');
    params.push(endDate);
  }
  if (customerId) {
    where.push('s.customer_id = ?');
    params.push(customerId);
  }

  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);

  const [rows] = await db.execute(
    `SELECT s.id, s.invoice_number AS invoiceNumber, s.customer_name AS customerName,
            s.subtotal, s.discount_amount AS discountAmount, s.gst_amount AS gstAmount,
            s.grand_total AS grandTotal, s.payment_method AS paymentMethod, s.sale_date AS saleDate,
            u.full_name AS cashierName
     FROM sales s
     LEFT JOIN users u ON u.id = s.created_by
     ${sqlWhere}
     ORDER BY s.sale_date DESC
     LIMIT ${safeLimit}`,
    params
  );
  return rows;
}

async function recentSales(limit = 5) {
  return listSales({ limit });
}

module.exports = { createSale, getSaleById, listSales, recentSales };
