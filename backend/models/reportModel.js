const db = require('../config/db');

function dateFilter(startDate, endDate, alias = 's') {
  const where = [];
  const params = [];
  if (startDate) {
    where.push(`DATE(${alias}.sale_date) >= ?`);
    params.push(startDate);
  }
  if (endDate) {
    where.push(`DATE(${alias}.sale_date) <= ?`);
    params.push(endDate);
  }
  return { where: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

async function getSalesReport({ startDate, endDate } = {}) {
  const filter = dateFilter(startDate, endDate, 's');

  const [sales] = await db.execute(
    `SELECT s.id, s.invoice_number AS invoiceNumber, s.customer_name AS customerName,
            s.grand_total AS grandTotal, s.payment_method AS paymentMethod, s.sale_date AS saleDate,
            u.full_name AS cashierName
     FROM sales s
     LEFT JOIN users u ON u.id = s.created_by
     ${filter.where}
     ORDER BY s.sale_date DESC`,
    filter.params
  );

  const [[summary]] = await db.execute(
    `SELECT COUNT(*) AS totalBills,
            COALESCE(SUM(subtotal), 0) AS subtotal,
            COALESCE(SUM(discount_amount), 0) AS discount,
            COALESCE(SUM(gst_amount), 0) AS gst,
            COALESCE(SUM(grand_total), 0) AS revenue
     FROM sales s
     ${filter.where}`,
    filter.params
  );

  const [dailyTrend] = await db.execute(
    `SELECT DATE(s.sale_date) AS saleDate, COALESCE(SUM(s.grand_total), 0) AS revenue
     FROM sales s
     ${filter.where}
     GROUP BY DATE(s.sale_date)
     ORDER BY saleDate`,
    filter.params
  );

  return { sales, summary, dailyTrend };
}

async function getStockReport() {
  const [items] = await db.execute(
    `SELECT m.id, m.name, c.name AS categoryName, m.quantity, m.unit,
            m.purchase_price AS purchasePrice, m.selling_price AS sellingPrice,
            (m.quantity * m.purchase_price) AS purchaseValue,
            (m.quantity * m.selling_price) AS sellingValue,
            DATE_FORMAT(m.expiry_date, '%Y-%m-%d') AS expiryDate
     FROM medicines m
     LEFT JOIN categories c ON c.id = m.category_id
     WHERE m.is_active = 1
     ORDER BY m.name`
  );

  const [[summary]] = await db.execute(
    `SELECT COALESCE(SUM(quantity * purchase_price), 0) AS purchaseValue,
            COALESCE(SUM(quantity * selling_price), 0) AS sellingValue,
            COALESCE(SUM(quantity), 0) AS units
     FROM medicines
     WHERE is_active = 1`
  );

  return { items, summary };
}

async function getLowExpiryReport() {
  const [lowStock] = await db.execute(
    `SELECT id, name, quantity, reorder_level AS reorderLevel, unit
     FROM medicines
     WHERE is_active = 1 AND quantity <= reorder_level
     ORDER BY quantity ASC`
  );

  const [expiringSoon] = await db.execute(
    `SELECT id, name, quantity, unit, DATE_FORMAT(expiry_date, '%Y-%m-%d') AS expiryDate
     FROM medicines
     WHERE is_active = 1 AND expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
     ORDER BY expiry_date ASC`
  );

  return { lowStock, expiringSoon };
}

async function getTopSellingMedicines({ startDate, endDate } = {}) {
  const filter = dateFilter(startDate, endDate, 's');
  const [rows] = await db.execute(
    `SELECT m.name, SUM(si.quantity) AS quantitySold, SUM(si.line_total) AS revenue
     FROM sale_items si
     JOIN sales s ON s.id = si.sale_id
     JOIN medicines m ON m.id = si.medicine_id
     ${filter.where}
     GROUP BY m.id, m.name
     ORDER BY quantitySold DESC
     LIMIT 10`,
    filter.params
  );
  return rows;
}

module.exports = { getSalesReport, getStockReport, getLowExpiryReport, getTopSellingMedicines };
