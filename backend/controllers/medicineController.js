const medicineModel = require('../models/medicineModel');

const allowedUnits = ['tablet', 'syrup', 'injection', 'capsule', 'ointment', 'drops'];

function numberValue(value) {
  return value === '' || value === null || value === undefined ? NaN : Number(value);
}

function medicinePayload(body) {
  return {
    category_id: body.category_id || body.categoryId || null,
    supplier_id: body.supplier_id || body.supplierId || null,
    name: (body.name || '').trim(),
    batch_number: (body.batch_number || body.batchNumber || '').trim(),
    manufacturer: (body.manufacturer || '').trim(),
    purchase_price: numberValue(body.purchase_price ?? body.purchasePrice),
    selling_price: numberValue(body.selling_price ?? body.sellingPrice),
    quantity: parseInt(body.quantity, 10),
    unit: body.unit,
    expiry_date: body.expiry_date || body.expiryDate,
    reorder_level: parseInt(body.reorder_level ?? body.reorderLevel, 10)
  };
}

function validateMedicine(payload) {
  if (!payload.name || !payload.batch_number || !payload.manufacturer || !payload.unit || !payload.expiry_date) {
    return 'Name, batch number, manufacturer, unit, and expiry date are required.';
  }
  if (!allowedUnits.includes(payload.unit)) {
    return 'Invalid unit selected.';
  }
  if ([payload.purchase_price, payload.selling_price].some((value) => Number.isNaN(value) || value < 0)) {
    return 'Purchase price and selling price must be valid positive numbers.';
  }
  if ([payload.quantity, payload.reorder_level].some((value) => Number.isNaN(value) || value < 0)) {
    return 'Quantity and reorder level must be valid positive numbers.';
  }
  return null;
}

async function listMedicines(req, res) {
  const result = await medicineModel.listMedicines({
    search: req.query.search || '',
    categoryId: req.query.categoryId || req.query.category_id,
    supplierId: req.query.supplierId || req.query.supplier_id,
    status: req.query.status,
    page: req.query.page,
    limit: req.query.limit
  });
  return res.json(result);
}

async function getMedicine(req, res) {
  const medicine = await medicineModel.getMedicineById(req.params.id);
  if (!medicine) return res.status(404).json({ message: 'Medicine not found.' });
  return res.json({ data: medicine });
}

async function createMedicine(req, res) {
  const payload = medicinePayload(req.body);
  const error = validateMedicine(payload);
  if (error) return res.status(400).json({ message: error });

  const medicine = await medicineModel.createMedicine(payload);
  return res.status(201).json({ message: 'Medicine added.', data: medicine });
}

async function updateMedicine(req, res) {
  const payload = medicinePayload(req.body);
  const error = validateMedicine(payload);
  if (error) return res.status(400).json({ message: error });

  const medicine = await medicineModel.updateMedicine(req.params.id, payload);
  if (!medicine) return res.status(404).json({ message: 'Medicine not found.' });
  return res.json({ message: 'Medicine updated.', data: medicine });
}

async function deleteMedicine(req, res) {
  await medicineModel.deleteMedicine(req.params.id);
  return res.json({ message: 'Medicine deleted.' });
}

async function searchMedicines(req, res) {
  const data = await medicineModel.searchMedicines(req.query.q || '');
  return res.json({ data });
}

module.exports = { listMedicines, getMedicine, createMedicine, updateMedicine, deleteMedicine, searchMedicines };
