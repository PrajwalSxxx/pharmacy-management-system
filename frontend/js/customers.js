let customers = [];

document.addEventListener('DOMContentLoaded', () => {
  initLayout('customers', ['admin']);
  bindCustomerEvents();
  loadCustomers();
});

function bindCustomerEvents() {
  document.getElementById('customerSearch').addEventListener('input', debounce(loadCustomers));
  document.getElementById('addCustomerBtn').addEventListener('click', openAddCustomer);
  document.getElementById('customerForm').addEventListener('submit', saveCustomer);
  document.getElementById('prescriptionForm').addEventListener('submit', savePrescription);
}

async function loadCustomers() {
  const body = document.getElementById('customerTableBody');
  body.innerHTML = '<tr><td colspan="5"><span class="loader"><span class="spinner"></span> Loading customers...</span></td></tr>';
  try {
    const query = document.getElementById('customerSearch').value.trim();
    const { data } = await apiFetch(`/customers?search=${encodeURIComponent(query)}&limit=100`);
    customers = data;
    renderCustomers();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function renderCustomers() {
  const body = document.getElementById('customerTableBody');
  if (!customers.length) {
    body.innerHTML = '<tr><td colspan="5">No customers found.</td></tr>';
    return;
  }
  body.innerHTML = customers.map((customer) => `
    <tr>
      <td><strong>${escapeHTML(customer.name)}</strong></td>
      <td>${escapeHTML(customer.phone)}</td>
      <td>${escapeHTML(customer.email || '-')}</td>
      <td>${escapeHTML(customer.address || '-')}</td>
      <td><div class="actions"><button class="btn secondary small" onclick="openHistory(${customer.id})"><i class="fa-solid fa-clock-rotate-left"></i> History</button><button class="btn secondary small" onclick="editCustomer(${customer.id})"><i class="fa-solid fa-pen"></i></button><button class="btn danger small" onclick="deleteCustomer(${customer.id})"><i class="fa-solid fa-trash"></i></button></div></td>
    </tr>
  `).join('');
}

function openAddCustomer() {
  document.getElementById('customerModalTitle').textContent = 'Add Customer';
  document.getElementById('customerForm').reset();
  document.getElementById('customerId').value = '';
  openModal('customerModal');
}

function editCustomer(id) {
  const customer = customers.find((item) => item.id === id);
  if (!customer) return;
  document.getElementById('customerModalTitle').textContent = 'Edit Customer';
  document.getElementById('customerId').value = customer.id;
  document.getElementById('customerName').value = customer.name;
  document.getElementById('customerPhone').value = customer.phone;
  document.getElementById('customerEmail').value = customer.email || '';
  document.getElementById('customerAddress').value = customer.address || '';
  openModal('customerModal');
}

async function saveCustomer(event) {
  event.preventDefault();
  const id = document.getElementById('customerId').value;
  const payload = {
    name: document.getElementById('customerName').value.trim(),
    phone: document.getElementById('customerPhone').value.trim(),
    email: document.getElementById('customerEmail').value.trim(),
    address: document.getElementById('customerAddress').value.trim()
  };

  if (!payload.name || !payload.phone) {
    toast('Customer name and phone are required.', 'error');
    return;
  }

  try {
    await apiFetch(id ? `/customers/${id}` : '/customers', { method: id ? 'PUT' : 'POST', body: payload });
    closeModal('customerModal');
    toast(id ? 'Customer updated.' : 'Customer added.');
    loadCustomers();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function deleteCustomer(id) {
  if (!confirm('Delete this customer from active list?')) return;
  try {
    await apiFetch(`/customers/${id}`, { method: 'DELETE' });
    toast('Customer deleted.');
    loadCustomers();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function openHistory(id) {
  const customer = customers.find((item) => item.id === id);
  document.getElementById('historyTitle').textContent = customer ? `${customer.name} History` : 'Purchase History';
  document.getElementById('prescriptionCustomerId').value = id;
  document.getElementById('prescriptionForm').reset();
  document.getElementById('prescriptionCustomerId').value = id;
  document.getElementById('prescriptionDate').value = new Date().toISOString().slice(0, 10);
  openModal('historyModal');

  try {
    const { data } = await apiFetch(`/customers/${id}/history`);
    renderHistory(data);
  } catch (error) {
    toast(error.message, 'error');
  }
}

function renderHistory(history) {
  const salesBody = document.getElementById('historySalesBody');
  salesBody.innerHTML = history.sales.length ? history.sales.map((sale) => `
    <tr><td>${escapeHTML(sale.invoiceNumber)}</td><td>${formatDate(sale.saleDate)}</td><td>${formatCurrency(sale.grandTotal)}</td><td>${escapeHTML(sale.paymentMethod)}</td></tr>
  `).join('') : '<tr><td colspan="4">No sales found.</td></tr>';

  const prescriptionBody = document.getElementById('prescriptionBody');
  prescriptionBody.innerHTML = history.prescriptions.length ? history.prescriptions.map((item) => `
    <tr><td>${formatDate(item.prescriptionDate)}</td><td>${escapeHTML(item.doctorName)}</td><td>${escapeHTML(item.medicinesPrescribed)}</td></tr>
  `).join('') : '<tr><td colspan="3">No prescriptions found.</td></tr>';
}

async function savePrescription(event) {
  event.preventDefault();
  const customerId = document.getElementById('prescriptionCustomerId').value;
  const payload = {
    doctorName: document.getElementById('doctorName').value.trim(),
    medicinesPrescribed: document.getElementById('medicinesPrescribed').value.trim(),
    prescriptionDate: document.getElementById('prescriptionDate').value,
    notes: document.getElementById('prescriptionNotes').value.trim()
  };

  if (!payload.doctorName || !payload.medicinesPrescribed || !payload.prescriptionDate) {
    toast('Doctor, medicines, and prescription date are required.', 'error');
    return;
  }

  try {
    await apiFetch(`/customers/${customerId}/prescriptions`, { method: 'POST', body: payload });
    toast('Prescription saved.');
    const { data } = await apiFetch(`/customers/${customerId}/history`);
    renderHistory(data);
    document.getElementById('prescriptionForm').reset();
    document.getElementById('prescriptionCustomerId').value = customerId;
    document.getElementById('prescriptionDate').value = new Date().toISOString().slice(0, 10);
  } catch (error) {
    toast(error.message, 'error');
  }
}
