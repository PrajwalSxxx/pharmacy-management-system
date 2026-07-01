let suppliers = [];
let purchaseOrders = [];
let orderMedicines = [];
let orderItems = [];

document.addEventListener('DOMContentLoaded', async () => {
  initLayout('suppliers', ['admin']);
  bindSupplierEvents();
  await Promise.all([loadSuppliers(), loadPurchaseOrders(), loadOrderMedicines()]);
});

function bindSupplierEvents() {
  document.getElementById('supplierSearch').addEventListener('input', debounce(loadSuppliers));
  document.getElementById('addSupplierBtn').addEventListener('click', openAddSupplier);
  document.getElementById('supplierForm').addEventListener('submit', saveSupplier);
  document.getElementById('addOrderBtn').addEventListener('click', openOrderModal);
  document.getElementById('addOrderItemBtn').addEventListener('click', addOrderItem);
  document.getElementById('orderForm').addEventListener('submit', createPurchaseOrder);
  document.getElementById('orderMedicine').addEventListener('change', fillOrderPrice);
}

async function loadSuppliers() {
  const body = document.getElementById('supplierTableBody');
  body.innerHTML = '<tr><td colspan="6"><span class="loader"><span class="spinner"></span> Loading suppliers...</span></td></tr>';
  try {
    const query = document.getElementById('supplierSearch').value.trim();
    const { data } = await apiFetch(`/suppliers?search=${encodeURIComponent(query)}`);
    suppliers = data;
    renderSuppliers();
    fillSupplierSelect();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function renderSuppliers() {
  const body = document.getElementById('supplierTableBody');
  if (!suppliers.length) {
    body.innerHTML = '<tr><td colspan="6">No suppliers found.</td></tr>';
    return;
  }
  body.innerHTML = suppliers.map((supplier) => `
    <tr>
      <td><strong>${escapeHTML(supplier.name)}</strong><br><small>${escapeHTML(supplier.address || '-')}</small></td>
      <td>${escapeHTML(supplier.contactPerson || '-')}</td>
      <td>${escapeHTML(supplier.phone)}</td>
      <td>${escapeHTML(supplier.email || '-')}</td>
      <td>${escapeHTML(supplier.medicinesSupplied || '-')}</td>
      <td><div class="actions"><button class="btn secondary small" onclick="editSupplier(${supplier.id})"><i class="fa-solid fa-pen"></i></button><button class="btn danger small" onclick="deleteSupplier(${supplier.id})"><i class="fa-solid fa-trash"></i></button></div></td>
    </tr>
  `).join('');
}

function openAddSupplier() {
  document.getElementById('supplierModalTitle').textContent = 'Add Supplier';
  document.getElementById('supplierForm').reset();
  document.getElementById('supplierId').value = '';
  openModal('supplierModal');
}

function editSupplier(id) {
  const supplier = suppliers.find((item) => item.id === id);
  if (!supplier) return;
  document.getElementById('supplierModalTitle').textContent = 'Edit Supplier';
  document.getElementById('supplierId').value = supplier.id;
  document.getElementById('supplierName').value = supplier.name;
  document.getElementById('supplierContact').value = supplier.contactPerson || '';
  document.getElementById('supplierPhone').value = supplier.phone;
  document.getElementById('supplierEmail').value = supplier.email || '';
  document.getElementById('supplierAddress').value = supplier.address || '';
  document.getElementById('supplierMedicines').value = supplier.medicinesSupplied || '';
  openModal('supplierModal');
}

async function saveSupplier(event) {
  event.preventDefault();
  const id = document.getElementById('supplierId').value;
  const payload = {
    name: document.getElementById('supplierName').value.trim(),
    contactPerson: document.getElementById('supplierContact').value.trim(),
    phone: document.getElementById('supplierPhone').value.trim(),
    email: document.getElementById('supplierEmail').value.trim(),
    address: document.getElementById('supplierAddress').value.trim(),
    medicinesSupplied: document.getElementById('supplierMedicines').value.trim()
  };

  if (!payload.name || !payload.phone) {
    toast('Supplier name and phone are required.', 'error');
    return;
  }

  try {
    await apiFetch(id ? `/suppliers/${id}` : '/suppliers', { method: id ? 'PUT' : 'POST', body: payload });
    closeModal('supplierModal');
    toast(id ? 'Supplier updated.' : 'Supplier added.');
    loadSuppliers();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function deleteSupplier(id) {
  if (!confirm('Delete this supplier from active list?')) return;
  try {
    await apiFetch(`/suppliers/${id}`, { method: 'DELETE' });
    toast('Supplier deleted.');
    loadSuppliers();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function loadPurchaseOrders() {
  const body = document.getElementById('orderTableBody');
  body.innerHTML = '<tr><td colspan="7"><span class="loader"><span class="spinner"></span> Loading orders...</span></td></tr>';
  try {
    const { data } = await apiFetch('/purchase-orders');
    purchaseOrders = data;
    renderPurchaseOrders();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function renderPurchaseOrders() {
  const body = document.getElementById('orderTableBody');
  if (!purchaseOrders.length) {
    body.innerHTML = '<tr><td colspan="7">No purchase orders found.</td></tr>';
    return;
  }
  body.innerHTML = purchaseOrders.map((order) => `
    <tr>
      <td>#${order.id}</td>
      <td>${escapeHTML(order.supplierName)}</td>
      <td>${formatDate(order.orderDate)}</td>
      <td><span class="badge ${order.status === 'received' ? 'success' : order.status === 'cancelled' ? 'danger' : 'warning'}">${escapeHTML(order.status)}</span></td>
      <td>${formatCurrency(order.totalAmount)}</td>
      <td>${order.itemCount}</td>
      <td>${order.status === 'pending' ? `<button class="btn success small" onclick="receiveOrder(${order.id})"><i class="fa-solid fa-check"></i> Receive</button>` : '-'}</td>
    </tr>
  `).join('');
}

async function loadOrderMedicines() {
  try {
    const { data } = await apiFetch('/medicines?limit=100');
    orderMedicines = data;
    fillMedicineSelect();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function fillSupplierSelect() {
  const select = document.getElementById('orderSupplier');
  if (!select) return;
  select.innerHTML = suppliers.map((supplier) => `<option value="${supplier.id}">${escapeHTML(supplier.name)}</option>`).join('');
}

function fillMedicineSelect() {
  const select = document.getElementById('orderMedicine');
  select.innerHTML = orderMedicines.map((medicine) => `<option value="${medicine.id}" data-price="${medicine.purchasePrice}">${escapeHTML(medicine.name)}</option>`).join('');
  fillOrderPrice();
}

function fillOrderPrice() {
  const option = document.getElementById('orderMedicine').selectedOptions[0];
  document.getElementById('orderPrice').value = option ? option.dataset.price : 0;
}

function openOrderModal() {
  orderItems = [];
  document.getElementById('orderForm').reset();
  document.getElementById('orderDate').value = new Date().toISOString().slice(0, 10);
  fillSupplierSelect();
  fillMedicineSelect();
  renderOrderItems();
  openModal('orderModal');
}

function addOrderItem() {
  const medicineSelect = document.getElementById('orderMedicine');
  const medicineId = Number(medicineSelect.value);
  const medicineName = medicineSelect.selectedOptions[0]?.textContent || '';
  const quantity = Number(document.getElementById('orderQty').value);
  const purchasePrice = Number(document.getElementById('orderPrice').value);

  if (!medicineId || quantity <= 0 || purchasePrice < 0) {
    toast('Select medicine, quantity, and price.', 'error');
    return;
  }

  orderItems.push({ medicineId, medicineName, quantity, purchasePrice });
  renderOrderItems();
}

function renderOrderItems() {
  const body = document.getElementById('orderItemsBody');
  if (!orderItems.length) {
    body.innerHTML = '<tr><td colspan="5">No items added.</td></tr>';
    return;
  }
  body.innerHTML = orderItems.map((item, index) => `
    <tr>
      <td>${escapeHTML(item.medicineName)}</td>
      <td>${item.quantity}</td>
      <td>${formatCurrency(item.purchasePrice)}</td>
      <td>${formatCurrency(item.quantity * item.purchasePrice)}</td>
      <td><button class="btn danger small" type="button" onclick="removeOrderItem(${index})"><i class="fa-solid fa-xmark"></i></button></td>
    </tr>
  `).join('');
}

function removeOrderItem(index) {
  orderItems.splice(index, 1);
  renderOrderItems();
}

async function createPurchaseOrder(event) {
  event.preventDefault();
  if (!orderItems.length) {
    toast('Add at least one purchase item.', 'error');
    return;
  }

  const payload = {
    supplier_id: document.getElementById('orderSupplier').value,
    order_date: document.getElementById('orderDate').value,
    notes: document.getElementById('orderNotes').value.trim(),
    items: orderItems.map((item) => ({ medicine_id: item.medicineId, quantity: item.quantity, purchase_price: item.purchasePrice }))
  };

  try {
    await apiFetch('/purchase-orders', { method: 'POST', body: payload });
    closeModal('orderModal');
    toast('Purchase order created.');
    loadPurchaseOrders();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function receiveOrder(id) {
  if (!confirm('Receive this purchase order and add quantities to stock?')) return;
  try {
    await apiFetch(`/purchase-orders/${id}/receive`, { method: 'PATCH' });
    toast('Purchase order received. Stock updated.');
    await Promise.all([loadPurchaseOrders(), loadOrderMedicines()]);
  } catch (error) {
    toast(error.message, 'error');
  }
}
