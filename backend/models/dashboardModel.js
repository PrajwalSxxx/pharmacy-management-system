const db = require('../config/db');
const saleModel = require('./saleModel');

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

async function getDashboardData() {
  const [[stock]] = await db.execute(
    `SELECT COUNT(*) AS medicineTypes, COALESCE(SUM(quantity), 0) AS totalStock
     FROM medicines
     WHERE is_active = 1`
  );

  const [[todaySales]] = await db.execute(
    `SELECT COALESCE(SUM(grand_total), 0) AS amount
     FROM sales
     WHERE DATE(sale_date) = CURDATE()`
  );

  const [[lowStock]] = await db.execute(
    `SELECT COUNT(*) AS count
     FROM medicines
     WHERE is_active = 1 AND quantity <= reorder_level`
  );

  const [[customers]] = await db.execute(
    `SELECT COUNT(*) AS count
     FROM customers
     WHERE is_active = 1`
  );

  const [[expiringSoon]] = await db.execute(
    `SELECT COUNT(*) AS count
     FROM medicines
     WHERE is_active = 1 AND expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)`
  );

  const [salesRows] = await db.execute(
    `SELECT DATE(sale_date) AS saleDay, COALESCE(SUM(grand_total), 0) AS total
     FROM sales
     WHERE DATE(sale_date) >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
     GROUP BY DATE(sale_date)
     ORDER BY saleDay`
  );

  const byDate = new Map(salesRows.map((row) => [String(row.saleDay), Number(row.total)]));
  const last7Days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = formatDate(date);
    last7Days.push({ date: key, total: byDate.get(key) || 0 });
  }

  return {
    stats: {
      totalStock: Number(stock.totalStock),
      medicineTypes: Number(stock.medicineTypes),
      todaySales: Number(todaySales.amount),
      lowStockCount: Number(lowStock.count),
      totalCustomers: Number(customers.count),
      expiringSoonCount: Number(expiringSoon.count)
    },
    last7Days,
    recentTransactions: await saleModel.recentSales(5)
  };
}

module.exports = { getDashboardData };
