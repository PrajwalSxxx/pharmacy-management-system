const purchaseOrderModel = require('../models/purchaseOrderModel');

function normalizeOrder(body) {
  return {
    supplier_id: body.supplier_id || body.supplierId,
    order_date: body.order_date || body.orderDate,
    notes: body.notes || '',
    items: body.items || []
  };
}

function validateOrder(order) {
  if (!order.supplier_id || !order.order_date) return 'Supplier and order date are required.';
  if (!Array.isArray(order.items) || order.items.length === 0) return 'At least one purchase item is required.';

  for (const item of order.items) {
    const medicineId = item.medicine_id || item.medicineId;
    const quantity = parseInt(item.quantity, 10);
    const price = Number(item.purchase_price ?? item.purchasePrice);
    if (!medicineId || Number.isNaN(quantity) || quantity <= 0 || Number.isNaN(price) || price < 0) {
      return 'Each purchase item must have medicine, quantity, and purchase price.';
    }
  }

  return null;
}

async function listPurchaseOrders(req, res) {
  res.json({ data: await purchaseOrderModel.listPurchaseOrders() });
}

async function getPurchaseOrder(req, res) {
  const order = await purchaseOrderModel.getPurchaseOrderById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Purchase order not found.' });
  return res.json({ data: order });
}

async function createPurchaseOrder(req, res) {
  const order = normalizeOrder(req.body);
  const error = validateOrder(order);
  if (error) return res.status(400).json({ message: error });

  const created = await purchaseOrderModel.createPurchaseOrder(order, req.user.id);
  return res.status(201).json({ message: 'Purchase order created.', data: created });
}

async function receivePurchaseOrder(req, res) {
  const order = await purchaseOrderModel.receivePurchaseOrder(req.params.id);
  return res.json({ message: 'Purchase order received and stock updated.', data: order });
}

module.exports = { listPurchaseOrders, getPurchaseOrder, createPurchaseOrder, receivePurchaseOrder };
