const customerModel = require('../models/customerModel');

function customerPayload(body) {
  return {
    name: (body.name || '').trim(),
    phone: (body.phone || '').trim(),
    email: (body.email || '').trim(),
    address: (body.address || '').trim()
  };
}

function validateCustomer(data) {
  if (!data.name || !data.phone) return 'Customer name and phone are required.';
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) return 'Enter a valid email address.';
  return null;
}

async function listCustomers(req, res) {
  const data = await customerModel.listCustomers({ search: req.query.search || '', limit: req.query.limit });
  return res.json({ data });
}

async function getCustomer(req, res) {
  const customer = await customerModel.getCustomerById(req.params.id);
  if (!customer) return res.status(404).json({ message: 'Customer not found.' });
  return res.json({ data: customer });
}

async function createCustomer(req, res) {
  const data = customerPayload(req.body);
  const error = validateCustomer(data);
  if (error) return res.status(400).json({ message: error });
  const customer = await customerModel.createCustomer(data);
  return res.status(201).json({ message: 'Customer added.', data: customer });
}

async function updateCustomer(req, res) {
  const data = customerPayload(req.body);
  const error = validateCustomer(data);
  if (error) return res.status(400).json({ message: error });
  const customer = await customerModel.updateCustomer(req.params.id, data);
  if (!customer) return res.status(404).json({ message: 'Customer not found.' });
  return res.json({ message: 'Customer updated.', data: customer });
}

async function deleteCustomer(req, res) {
  await customerModel.deleteCustomer(req.params.id);
  return res.json({ message: 'Customer deleted.' });
}

async function purchaseHistory(req, res) {
  const history = await customerModel.getPurchaseHistory(req.params.id);
  return res.json({ data: history });
}

async function addPrescription(req, res) {
  const data = {
    doctor_name: (req.body.doctor_name || req.body.doctorName || '').trim(),
    medicines_prescribed: (req.body.medicines_prescribed || req.body.medicinesPrescribed || '').trim(),
    prescription_date: req.body.prescription_date || req.body.prescriptionDate,
    notes: (req.body.notes || '').trim()
  };

  if (!data.doctor_name || !data.medicines_prescribed || !data.prescription_date) {
    return res.status(400).json({ message: 'Doctor name, medicines prescribed, and date are required.' });
  }

  const prescription = await customerModel.addPrescription(req.params.id, data);
  return res.status(201).json({ message: 'Prescription saved.', data: prescription });
}

module.exports = {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  purchaseHistory,
  addPrescription
};
