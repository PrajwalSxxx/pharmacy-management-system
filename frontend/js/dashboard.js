let salesChart;

document.addEventListener('DOMContentLoaded', () => {
  initLayout('dashboard');
  loadDashboard();
});

async function loadDashboard() {
  try {
    const { data } = await apiFetch('/dashboard');
    const stats = data.stats;

    animateNumber(document.getElementById('statTotalStock'), stats.totalStock);
    animateNumber(document.getElementById('statTodaySales'), stats.todaySales, true);
    animateNumber(document.getElementById('statLowStock'), stats.lowStockCount);
    animateNumber(document.getElementById('statCustomers'), stats.totalCustomers);
    animateNumber(document.getElementById('statExpiring'), stats.expiringSoonCount);

    renderRecentTransactions(data.recentTransactions);
    renderSalesChart(data.last7Days);

    if (stats.lowStockCount > 0 || stats.expiringSoonCount > 0) {
      console.warn(`Stock alert: ${stats.lowStockCount} low stock and ${stats.expiringSoonCount} expiring soon medicines.`);
      toast('Console alert simulated for low stock and expiring medicines.', 'warning');
    }
  } catch (error) {
    toast(error.message, 'error');
  }
}

function animateNumber(element, target, currency = false) {
  const duration = 850;
  const startTime = performance.now();
  const end = Number(target || 0);

  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const value = end * progress;
    element.textContent = currency ? formatCurrency(value) : Math.round(value).toLocaleString('en-IN');
    if (progress < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

function renderRecentTransactions(rows) {
  const body = document.getElementById('recentTransactionsBody');
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="4">No recent transactions.</td></tr>';
    return;
  }

  body.innerHTML = rows.map((sale) => `
    <tr>
      <td>${escapeHTML(sale.invoiceNumber)}</td>
      <td>${escapeHTML(sale.customerName)}</td>
      <td>${formatCurrency(sale.grandTotal)}</td>
      <td>${formatDate(sale.saleDate)}</td>
    </tr>
  `).join('');
}

function renderSalesChart(rows) {
  const labels = rows.map((row) => row.date.slice(5));
  const values = rows.map((row) => Number(row.total));
  const ctx = document.getElementById('salesChart');

  if (salesChart) salesChart.destroy();
  salesChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Sales',
        data: values,
        borderColor: '#DA7756',
        backgroundColor: 'rgba(218, 119, 86, 0.16)',
        tension: 0.35,
        fill: true,
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } }
    }
  });
}
