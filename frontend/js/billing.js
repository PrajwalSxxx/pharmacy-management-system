let cart = [];
let selectedCustomer = null;

document.addEventListener('DOMContentLoaded', () => {
  initLayout('billing');
  bindBillingEvents();
});

function bindBillingEvents() {
  document.getElementById('medicineSearch').addEventListener('input', debounce(searchMedicines));
  document.getElementById('customerSearch').addEventListener('input', debounce(searchCustomers));
  document.getElementById('customerName').addEventListener('input', () => { selectedCustomer = null; });
  document.getElementById('discountAmount').addEventListener('input', renderTotals);
  document.getElementById('gstRate').addEventListener('input', renderTotals);
  document.getElementById('clearCartBtn').addEventListener('click', () => { cart = []; renderCart(); });
  document.getElementById('checkoutBtn').addEventListener('click', checkout);
  document.getElementById('printInvoiceBtn').addEventListener('click', () => window.print());
}

async function searchMedicines() {
  const query = document.getElementById('medicineSearch').value.trim();
  const results = document.getElementById('medicineResults');
  if (query.length < 1) {
    results.innerHTML = '';
    return;
  }

  try {
    const { data } = await apiFetch(`/medicines/search?q=${encodeURIComponent(query)}`);
    results.innerHTML = data.length ? data.map((medicine) => `
      <div class="result-item" onclick='addToCart(${JSON.stringify(medicine).replace(/'/g, '&#039;')})'>
        <div><strong>${escapeHTML(medicine.name)}</strong><br><small>${escapeHTML(medicine.batchNumber)} | Stock: ${medicine.quantity} ${escapeHTML(medicine.unit)}</small></div>
        <strong>${formatCurrency(medicine.sellingPrice)}</strong>
      </div>
    `).join('') : '<div class="empty-state">No medicines found.</div>';
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function searchCustomers() {
  const query = document.getElementById('customerSearch').value.trim();
  const results = document.getElementById('customerResults');
  if (query.length < 1) {
    results.innerHTML = '';
    return;
  }

  try {
    const { data } = await apiFetch(`/customers?search=${encodeURIComponent(query)}&limit=8`);
    results.innerHTML = data.length ? data.map((customer) => `
      <div class="result-item" onclick='selectCustomer(${JSON.stringify(customer).replace(/'/g, '&#039;')})'>
        <div><strong>${escapeHTML(customer.name)}</strong><br><small>${escapeHTML(customer.phone)}</small></div>
        <span class="badge info">Select</span>
      </div>
    `).join('') : '<div class="empty-state">No customers found.</div>';
  } catch (error) {
    toast(error.message, 'error');
  }
}

function selectCustomer(customer) {
  selectedCustomer = customer;
  document.getElementById('customerName').value = customer.name;
  document.getElementById('customerResults').innerHTML = `<div class="badge success">Selected: ${escapeHTML(customer.name)}</div>`;
}

function addToCart(medicine) {
  const existing = cart.find((item) => item.id === medicine.id);
  if (existing) {
    if (existing.quantity >= Number(medicine.quantity)) {
      toast('Insufficient stock for this medicine.', 'error');
      return;
    }
    existing.quantity += 1;
  } else {
    cart.push({
      id: medicine.id,
      name: medicine.name,
      unit: medicine.unit,
      stock: Number(medicine.quantity),
      price: Number(medicine.sellingPrice),
      quantity: 1
    });
  }
  renderCart();
}

function updateCartQuantity(index, value) {
  const quantity = parseInt(value, 10);
  const item = cart[index];
  if (!item) return;

  if (Number.isNaN(quantity) || quantity <= 0) {
    item.quantity = 1;
  } else if (quantity > item.stock) {
    item.quantity = item.stock;
    toast(`Only ${item.stock} units available for ${item.name}.`, 'warning');
  } else {
    item.quantity = quantity;
  }
  renderCart();
}

function removeCartItem(index) {
  cart.splice(index, 1);
  renderCart();
}

function renderCart() {
  const body = document.getElementById('cartBody');
  if (!cart.length) {
    body.innerHTML = '<tr><td colspan="5">Cart is empty.</td></tr>';
    renderTotals();
    return;
  }

  body.innerHTML = cart.map((item, index) => `
    <tr>
      <td><strong>${escapeHTML(item.name)}</strong><br><small>Available: ${item.stock} ${escapeHTML(item.unit)}</small></td>
      <td><input type="number" min="1" max="${item.stock}" value="${item.quantity}" onchange="updateCartQuantity(${index}, this.value)" style="width:82px"></td>
      <td>${formatCurrency(item.price)}</td>
      <td>${formatCurrency(item.price * item.quantity)}</td>
      <td><button class="btn danger small" onclick="removeCartItem(${index})"><i class="fa-solid fa-xmark"></i></button></td>
    </tr>
  `).join('');
  renderTotals();
}

function calculateTotals() {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = Math.min(Math.max(Number(document.getElementById('discountAmount').value || 0), 0), subtotal);
  const gstRate = Math.max(Number(document.getElementById('gstRate').value || 0), 0);
  const gst = (subtotal - discount) * (gstRate / 100);
  return { subtotal, discount, gst, grandTotal: subtotal - discount + gst };
}

function renderTotals() {
  const totals = calculateTotals();
  document.getElementById('subtotalText').textContent = formatCurrency(totals.subtotal);
  document.getElementById('discountText').textContent = formatCurrency(totals.discount);
  document.getElementById('gstText').textContent = formatCurrency(totals.gst);
  document.getElementById('grandTotalText').textContent = formatCurrency(totals.grandTotal);
}

async function checkout() {
  if (!cart.length) {
    toast('Cart is empty.', 'warning');
    return;
  }

  const payload = {
    customer_id: selectedCustomer?.id || null,
    customer_name: document.getElementById('customerName').value.trim() || 'Walk-in Customer',
    discount_amount: Number(document.getElementById('discountAmount').value || 0),
    gst_rate: Number(document.getElementById('gstRate').value || 0),
    payment_method: document.getElementById('paymentMethod').value,
    items: cart.map((item) => ({ medicine_id: item.id, quantity: item.quantity }))
  };

  try {
    const result = await apiFetch('/sales', { method: 'POST', body: payload });
    toast('Sale completed and stock updated.');
    renderInvoice(result.data);
    cart = [];
    selectedCustomer = null;
    document.getElementById('customerName').value = '';
    document.getElementById('customerSearch').value = '';
    document.getElementById('customerResults').innerHTML = '';
    document.getElementById('medicineSearch').value = '';
    document.getElementById('medicineResults').innerHTML = '';
    renderCart();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function renderInvoice(sale) {
  const invoice = document.getElementById('invoiceContent');
  invoice.innerHTML = `
    <div class="invoice">
      <div class="invoice-header">
        <div><h2>PharmaCare</h2><p>College Road, Pune<br>Phone: 98765 43210</p></div>
        <div><h3>Invoice</h3><p><strong>${escapeHTML(sale.invoiceNumber)}</strong></p></div>
      </div>
      <div class="invoice-meta">
        <span><strong>Date:</strong> ${formatDate(sale.saleDate)}</span>
        <span><strong>Customer:</strong> ${escapeHTML(sale.customerName)}</span>
        <span><strong>Cashier:</strong> ${escapeHTML(sale.cashierName || '-')}</span>
        <span><strong>Payment:</strong> ${escapeHTML(sale.paymentMethod)}</span>
      </div>
      <table>
        <thead><tr><th>Medicine</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
        <tbody>${sale.items.map((item) => `<tr><td>${escapeHTML(item.medicineName)}</td><td>${item.quantity}</td><td>${formatCurrency(item.unitPrice)}</td><td>${formatCurrency(item.lineTotal)}</td></tr>`).join('')}</tbody>
      </table>
      <div class="totals-box" style="margin-top:16px">
        <div class="total-row"><span>Subtotal</span><strong>${formatCurrency(sale.subtotal)}</strong></div>
        <div class="total-row"><span>Discount</span><strong>${formatCurrency(sale.discountAmount)}</strong></div>
        <div class="total-row"><span>GST</span><strong>${formatCurrency(sale.gstAmount)}</strong></div>
        <div class="total-row grand-total"><span>Grand Total</span><strong>${formatCurrency(sale.grandTotal)}</strong></div>
      </div>
      <p style="text-align:center;margin-top:18px">Thank you. Get well soon.</p>
    </div>
  `;
  openModal('invoiceModal');
}
