const db = require('../config/db');

async function listPurchaseOrders() {
  const [rows] = await db.execute(
    `SELECT po.id, po.supplier_id AS supplierId, s.name AS supplierName,
            DATE_FORMAT(po.order_date, '%Y-%m-%d') AS orderDate,
            po.status, po.total_amount AS totalAmount, po.notes,
            DATE_FORMAT(po.received_date, '%Y-%m-%d') AS receivedDate,
            COUNT(poi.id) AS itemCount
     FROM purchase_orders po
     JOIN suppliers s ON s.id = po.supplier_id
     LEFT JOIN purchase_order_items poi ON poi.purchase_order_id = po.id
     GROUP BY po.id
     ORDER BY po.created_at DESC`
  );
  return rows;
}

async function getPurchaseOrderById(id) {
  const [orders] = await db.execute(
    `SELECT po.id, po.supplier_id AS supplierId, s.name AS supplierName,
            DATE_FORMAT(po.order_date, '%Y-%m-%d') AS orderDate,
            po.status, po.total_amount AS totalAmount, po.notes,
            DATE_FORMAT(po.received_date, '%Y-%m-%d') AS receivedDate
     FROM purchase_orders po
     JOIN suppliers s ON s.id = po.supplier_id
     WHERE po.id = ?`,
    [id]
  );

  if (!orders[0]) return null;

  const [items] = await db.execute(
    `SELECT poi.id, poi.medicine_id AS medicineId, m.name AS medicineName,
            poi.quantity, poi.purchase_price AS purchasePrice, poi.line_total AS lineTotal
     FROM purchase_order_items poi
     JOIN medicines m ON m.id = poi.medicine_id
     WHERE poi.purchase_order_id = ?`,
    [id]
  );

  return { ...orders[0], items };
}

async function createPurchaseOrder(data, userId) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    const items = data.items || [];
    let total = 0;

    items.forEach((item) => {
      total += Number(item.quantity) * Number(item.purchase_price ?? item.purchasePrice);
    });

    const [result] = await connection.execute(
      `INSERT INTO purchase_orders (supplier_id, order_date, status, total_amount, notes, created_by)
       VALUES (?, ?, 'pending', ?, ?, ?)`,
      [data.supplier_id || data.supplierId, data.order_date || data.orderDate, total, data.notes || null, userId]
    );

    for (const item of items) {
      const quantity = parseInt(item.quantity, 10);
      const price = Number(item.purchase_price ?? item.purchasePrice);
      await connection.execute(
        `INSERT INTO purchase_order_items (purchase_order_id, medicine_id, quantity, purchase_price, line_total)
         VALUES (?, ?, ?, ?, ?)`,
        [result.insertId, item.medicine_id || item.medicineId, quantity, price, quantity * price]
      );
    }

    await connection.commit();
    return getPurchaseOrderById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function receivePurchaseOrder(id) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute('SELECT id, status FROM purchase_orders WHERE id = ? FOR UPDATE', [id]);
    const order = orders[0];

    if (!order) {
      const error = new Error('Purchase order not found.');
      error.status = 404;
      throw error;
    }

    if (order.status !== 'pending') {
      const error = new Error('Only pending purchase orders can be received.');
      error.status = 400;
      throw error;
    }

    const [items] = await connection.execute(
      'SELECT medicine_id, quantity, purchase_price FROM purchase_order_items WHERE purchase_order_id = ?',
      [id]
    );

    for (const item of items) {
      await connection.execute(
        'UPDATE medicines SET quantity = quantity + ?, purchase_price = ? WHERE id = ?',
        [item.quantity, item.purchase_price, item.medicine_id]
      );
    }

    await connection.execute(
      "UPDATE purchase_orders SET status = 'received', received_date = CURDATE() WHERE id = ?",
      [id]
    );

    await connection.commit();
    return getPurchaseOrderById(id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { listPurchaseOrders, getPurchaseOrderById, createPurchaseOrder, receivePurchaseOrder };
