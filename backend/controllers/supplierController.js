const supplierModel = require('../models/supplierModel');

function payload(body) {
  return {
    name: (body.name || '').trim(),
    contact_person: (body.contact_person || body.contactPerson || '').trim(),
    phone: (body.phone || '').trim(),
    email: (body.email || '').trim(),
    address: (body.address || '').trim(),
    medicines_supplied: (body.medicines_supplied || body.medicinesSupplied || '').trim()
  };
}

function validate(data) {
  if (!data.name || !data.phone) return 'Supplier name and phone are required.';
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) return 'Enter a valid email address.';
  return null;
}

async function listSuppliers(req, res) {
  res.json({ data: await supplierModel.listSuppliers(req.query.search || '') });
}

async function getSupplier(req, res) {
  const supplier = await supplierModel.getSupplierById(req.params.id);
  if (!supplier) return res.status(404).json({ message: 'Supplier not found.' });
  return res.json({ data: supplier });
}

async function createSupplier(req, res) {
  const data = payload(req.body);
  const error = validate(data);
  if (error) return res.status(400).json({ message: error });
  const supplier = await supplierModel.createSupplier(data);
  return res.status(201).json({ message: 'Supplier added.', data: supplier });
}

async function updateSupplier(req, res) {
  const data = payload(req.body);
  const error = validate(data);
  if (error) return res.status(400).json({ message: error });
  const supplier = await supplierModel.updateSupplier(req.params.id, data);
  if (!supplier) return res.status(404).json({ message: 'Supplier not found.' });
  return res.json({ message: 'Supplier updated.', data: supplier });
}

async function deleteSupplier(req, res) {
  await supplierModel.deleteSupplier(req.params.id);
  return res.json({ message: 'Supplier deleted.' });
}

module.exports = { listSuppliers, getSupplier, createSupplier, updateSupplier, deleteSupplier };
