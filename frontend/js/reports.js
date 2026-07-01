let salesReportRows = [];
let stockReportRows = [];
let salesTrendChart;
let topSellingChart;

document.addEventListener('DOMContentLoaded', () => {
  initLayout('reports', ['admin']);
  bindReportEvents();
  setDefaultDates();
  loadReports();
});

function bindReportEvents() {
  document.getElementById('applyReportFilter').addEventListener('click', loadReports);
  document.getElementById('printReportBtn').addEventListener('click', () => window.print());
  document.getElementById('exportSalesBtn').addEventListener('click', () => downloadCSV('sales-report.csv', salesReportRows));
  document.getElementById('exportStockBtn').addEventListener('click', () => downloadCSV('stock-report.csv', stockReportRows));
}

function setDefaultDates() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 6);
  document.getElementById('startDate').value = start.toISOString().slice(0, 10);
  document.getElementById('endDate').value = end.toISOString().slice(0, 10);
}

function reportParams() {
  return new URLSearchParams({
    startDate: document.getElementById('startDate').value,
    endDate: document.getElementById('endDate').value
  }).toString();
}

async function loadReports() {
  try {
    const params = reportParams();
    const [sales, stock, lowExpiry, topSelling] = await Promise.all([
      apiFetch(`/reports/sales?${params}`),
      apiFetch('/reports/stock'),
      apiFetch('/reports/low-expiry'),
      apiFetch(`/reports/top-selling?${params}`)
    ]);

    salesReportRows = sales.data.sales;
    stockReportRows = stock.data.items;
    renderSalesSummary(sales.data.summary, stock.data.summary);
    renderSalesTable(sales.data.sales);
    renderLowExpiry(lowExpiry.data);
    renderSalesTrend(sales.data.dailyTrend);
    renderTopSelling(topSelling.data);
  } catch (error) {
    toast(error.message, 'error');
  }
}

function renderSalesSummary(summary, stockSummary) {
  document.getElementById('reportBills').textContent = Number(summary.totalBills || 0).toLocaleString('en-IN');
  document.getElementById('reportRevenue').textContent = formatCurrency(summary.revenue);
  document.getElementById('reportStockValue').textContent = formatCurrency(stockSummary.sellingValue);
}

function renderSalesTable(rows) {
  const body = document.getElementById('salesReportBody');
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="6">No sales found for selected dates.</td></tr>';
    return;
  }
  body.innerHTML = rows.map((sale) => `
    <tr>
      <td>${escapeHTML(sale.invoiceNumber)}</td>
      <td>${escapeHTML(sale.customerName)}</td>
      <td>${formatDate(sale.saleDate)}</td>
      <td>${escapeHTML(sale.cashierName || '-')}</td>
      <td>${escapeHTML(sale.paymentMethod)}</td>
      <td>${formatCurrency(sale.grandTotal)}</td>
    </tr>
  `).join('');
}

function renderLowExpiry(data) {
  const lowBody = document.getElementById('lowStockBody');
  lowBody.innerHTML = data.lowStock.length ? data.lowStock.map((item) => `
    <tr><td>${escapeHTML(item.name)}</td><td>${item.quantity} ${escapeHTML(item.unit)}</td><td>${item.reorderLevel}</td></tr>
  `).join('') : '<tr><td colspan="3">No low stock medicines.</td></tr>';

  const expiryBody = document.getElementById('expiryBody');
  expiryBody.innerHTML = data.expiringSoon.length ? data.expiringSoon.map((item) => `
    <tr><td>${escapeHTML(item.name)}</td><td>${item.quantity} ${escapeHTML(item.unit)}</td><td>${formatDate(item.expiryDate)}</td></tr>
  `).join('') : '<tr><td colspan="3">No medicines expiring soon.</td></tr>';
}

function renderSalesTrend(rows) {
  const labels = rows.map((row) => String(row.saleDate).slice(0, 10));
  const values = rows.map((row) => Number(row.revenue));
  if (salesTrendChart) salesTrendChart.destroy();
  salesTrendChart = new Chart(document.getElementById('salesTrendChart'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Revenue', data: values, backgroundColor: 'rgba(218,119,86,0.72)', borderRadius: 8 }] },
    options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
  });
}

function renderTopSelling(rows) {
  const labels = rows.map((row) => row.name);
  const values = rows.map((row) => Number(row.quantitySold));
  if (topSellingChart) topSellingChart.destroy();
  topSellingChart = new Chart(document.getElementById('topSellingChart'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Qty Sold', data: values, backgroundColor: 'rgba(47,158,109,0.72)', borderRadius: 8 }] },
    options: { indexAxis: 'y', responsive: true, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
  });
}
