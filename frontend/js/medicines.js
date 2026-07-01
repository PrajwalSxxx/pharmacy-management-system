let medicineState = { page: 1, totalPages: 1, medicines: [], isAdmin: false };

document.addEventListener('DOMContentLoaded', async () => {
  const user = initLayout('medicines');
  medicineState.isAdmin = user.role === 'admin';

  bindMedicineEvents();
  await loadMedicineFilters();
  await loadMedicines();
});

function bindMedicineEvents() {
  document.getElementById('medicineSearch').addEventListener('input', debounce(() => {
    medicineState.page = 1;
    loadMedicines();
  }));
  document.getElementById('categoryFilter').addEventListener('change', () => { medicineState.page = 1; loadMedicines(); });
  document.getElementById('statusFilter').addEventListener('change', () => { medicineState.page = 1; loadMedicines(); });
  document.getElementById('prevPage').addEventListener('click', () => {
    if (medicineState.page > 1) {
      medicineState.page -= 1;
      loadMedicines();
    }
  });
  document.getElementById('nextPage').addEventListener('click', () => {
    if (medicineState.page < medicineState.totalPages) {
      medicineState.page += 1;
      loadMedicines();
    }
  });
  document.getElementById('addMedicineBtn')?.addEventListener('click', openAddMedicine);
  document.getElementById('medicineForm').addEventListener('submit', saveMedicine);
}

async function loadMedicineFilters() {
  const categoryFilter = document.getElementById('categoryFilter');
  const categorySelect = document.getElementById('medicineCategory');
  const supplierSelect = document.getElementById('medicineSupplier');

  try {
    const categories = await apiFetch('/categories');
    const categoryOptions = categories.data.map((category) => `<option value="${category.id}">${escapeHTML(category.name)}</option>`).join('');
    categoryFilter.innerHTML = `<option value="">All categories</option>${categoryOptions}`;
    categorySelect.innerHTML = `<option value="">No category</option>${categoryOptions}`;

    if (medicineState.isAdmin) {
      const suppliers = await apiFetch('/suppliers');
      supplierSelect.innerHTML = '<option value="">No supplier</option>' + suppliers.data.map((supplier) => `<option value="${supplier.id}">${escapeHTML(supplier.name)}</option>`).join('');
    }
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function loadMedicines() {
  const body = document.getElementById('medicineTableBody');
  body.innerHTML = '<tr><td colspan="8"><span class="loader"><span class="spinner"></span> Loading medicines...</span></td></tr>';

  const params = new URLSearchParams({
    page: medicineState.page,
    limit: 8,
    search: document.getElementById('medicineSearch').value.trim(),
    categoryId: document.getElementById('categoryFilter').value,
    status: document.getElementById('statusFilter').value
  });

  try {
    const result = await apiFetch(`/medicines?${params}`);
    medicineState.medicines = result.data;
    medicineState.totalPages = result.pagination.totalPages;
    renderMedicineTable(result.data);
    document.getElementById('pageInfo').textContent = `Page ${result.pagination.page} of ${result.pagination.totalPages}`;
  } catch (error) {
    toast(error.message, 'error');
    body.innerHTML = '<tr><td colspan="8">Failed to load medicines.</td></tr>';
  }
}

function renderMedicineTable(medicines) {
  const body = document.getElementById('medicineTableBody');
  if (!medicines.length) {
    body.innerHTML = '<tr><td colspan="8">No medicines found.</td></tr>';
    return;
  }

  body.innerHTML = medicines.map((medicine) => `
    <tr>
      <td><strong>${escapeHTML(medicine.name)}</strong><br><small>${escapeHTML(medicine.manufacturer)}</small></td>
      <td>${escapeHTML(medicine.categoryName || '-')}</td>
      <td>${escapeHTML(medicine.batchNumber)}</td>
      <td>${formatCurrency(medicine.sellingPrice)}<br><small>Buy ${formatCurrency(medicine.purchasePrice)}</small></td>
      <td>${medicine.quantity} ${escapeHTML(medicine.unit)}</td>
      <td>${formatDate(medicine.expiryDate)}</td>
      <td>${statusBadges(medicine)}</td>
      ${medicineState.isAdmin ? `<td><div class="actions"><button class="btn secondary small" onclick="editMedicine(${medicine.id})"><i class="fa-solid fa-pen"></i></button><button class="btn danger small" onclick="deleteMedicine(${medicine.id})"><i class="fa-solid fa-trash"></i></button></div></td>` : ''}
    </tr>
  `).join('');
}

function statusBadges(medicine) {
  const badges = [];
  if (medicine.isLowStock) badges.push('<span class="badge danger">Low stock</span>');
  if (medicine.isExpiringSoon) badges.push('<span class="badge warning">Expiring soon</span>');
  if (!badges.length) badges.push('<span class="badge success">Healthy</span>');
  return badges.join(' ');
}

function openAddMedicine() {
  document.getElementById('medicineModalTitle').textContent = 'Add Medicine';
  document.getElementById('medicineForm').reset();
  document.getElementById('medicineId').value = '';
  openModal('medicineModal');
}

function editMedicine(id) {
  const medicine = medicineState.medicines.find((item) => item.id === id);
  if (!medicine) return;

  document.getElementById('medicineModalTitle').textContent = 'Edit Medicine';
  document.getElementById('medicineId').value = medicine.id;
  document.getElementById('medicineName').value = medicine.name;
  document.getElementById('medicineCategory').value = medicine.categoryId || '';
  document.getElementById('medicineBatch').value = medicine.batchNumber;
  document.getElementById('medicineManufacturer').value = medicine.manufacturer;
  document.getElementById('medicineSupplier').value = medicine.supplierId || '';
  document.getElementById('medicineUnit').value = medicine.unit;
  document.getElementById('medicinePurchasePrice').value = medicine.purchasePrice;
  document.getElementById('medicineSellingPrice').value = medicine.sellingPrice;
  document.getElementById('medicineQuantity').value = medicine.quantity;
  document.getElementById('medicineReorder').value = medicine.reorderLevel;
  document.getElementById('medicineExpiry').value = medicine.expiryDate;
  openModal('medicineModal');
}

async function saveMedicine(event) {
  event.preventDefault();
  const id = document.getElementById('medicineId').value;
  const payload = {
    name: document.getElementById('medicineName').value.trim(),
    categoryId: document.getElementById('medicineCategory').value || null,
    batchNumber: document.getElementById('medicineBatch').value.trim(),
    manufacturer: document.getElementById('medicineManufacturer').value.trim(),
    supplierId: document.getElementById('medicineSupplier').value || null,
    unit: document.getElementById('medicineUnit').value,
    purchasePrice: Number(document.getElementById('medicinePurchasePrice').value),
    sellingPrice: Number(document.getElementById('medicineSellingPrice').value),
    quantity: Number(document.getElementById('medicineQuantity').value),
    reorderLevel: Number(document.getElementById('medicineReorder').value),
    expiryDate: document.getElementById('medicineExpiry').value
  };

  if (!payload.name || !payload.batchNumber || !payload.manufacturer || !payload.expiryDate) {
    toast('Please fill all required medicine fields.', 'error');
    return;
  }

  try {
    await apiFetch(id ? `/medicines/${id}` : '/medicines', { method: id ? 'PUT' : 'POST', body: payload });
    closeModal('medicineModal');
    toast(id ? 'Medicine updated.' : 'Medicine added.');
    loadMedicines();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function deleteMedicine(id) {
  if (!confirm('Delete this medicine from active inventory?')) return;
  try {
    await apiFetch(`/medicines/${id}`, { method: 'DELETE' });
    toast('Medicine deleted.');
    loadMedicines();
  } catch (error) {
    toast(error.message, 'error');
  }
}
