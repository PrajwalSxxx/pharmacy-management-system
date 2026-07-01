const saleModel = require('../models/saleModel');

function validateSale(body) {
  if (!Array.isArray(body.items) || body.items.length === 0) return 'Cart is empty.';
  for (const item of body.items) {
    const medicineId = item.medicine_id || item.medicineId || item.id;
    const quantity = parseInt(item.quantity, 10);
    if (!medicineId || Number.isNaN(quantity) || quantity <= 0) {
      return 'Each cart item must have a medicine and a valid quantity.';
    }
  }
  if (body.payment_method && !['cash', 'card', 'upi'].includes(body.payment_method)) {
    return 'Invalid payment method.';
  }
  return null;
}

async function createSale(req, res) {
  const error = validateSale(req.body);
  if (error) return res.status(400).json({ message: error });

  const sale = await saleModel.createSale(req.body, req.user.id);
  return res.status(201).json({ message: 'Sale completed.', data: sale });
}

async function getSale(req, res) {
  const sale = await saleModel.getSaleById(req.params.id);
  if (!sale) return res.status(404).json({ message: 'Sale not found.' });
  return res.json({ data: sale });
}

async function listSales(req, res) {
  const sales = await saleModel.listSales({
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    customerId: req.query.customerId,
    limit: req.query.limit
  });
  return res.json({ data: sales });
}

module.exports = { createSale, getSale, listSales };
