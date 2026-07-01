const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('pms_token');
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('pms_user'));
  } catch (error) {
    return null;
  }
}

function setSession(token, user) {
  localStorage.setItem('pms_token', token);
  localStorage.setItem('pms_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('pms_token');
  localStorage.removeItem('pms_user');
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;

  let body = options.body;
  if (body && !(body instanceof FormData) && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers, body });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (!response.ok) {
    if (response.status === 401) {
      clearSession();
      if (!location.pathname.endsWith('/index.html') && location.pathname !== '/') {
        localStorage.setItem('pms_pending_toast', 'Session expired. Please login again.');
        location.href = 'index.html';
      }
    }
    throw new Error(data.message || 'Request failed.');
  }

  return data;
}

function requireAuth(allowedRoles) {
  const token = getToken();
  const user = getCurrentUser();
  if (!token || !user) {
    location.href = 'index.html';
    return null;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    localStorage.setItem('pms_pending_toast', 'You do not have permission to open that page.');
    location.href = 'dashboard.html';
    return null;
  }
  return user;
}

function initLayout(pageName, allowedRoles) {
  const user = requireAuth(allowedRoles);
  if (!user) return null;

  document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = user.fullName; });
  document.querySelectorAll('[data-user-role]').forEach((el) => { el.textContent = user.role === 'admin' ? 'Admin' : 'Staff'; });
  document.querySelectorAll('[data-avatar]').forEach((el) => { el.textContent = user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'; });

  document.querySelectorAll('[data-role="admin"]').forEach((el) => {
    if (user.role !== 'admin') el.style.display = 'none';
  });

  document.querySelectorAll('[data-admin-only]').forEach((el) => {
    if (user.role !== 'admin') el.style.display = 'none';
  });

  document.querySelectorAll('.nav-link').forEach((link) => {
    if (link.dataset.pageLink === pageName) link.classList.add('active');
  });

  const sidebar = document.getElementById('sidebar');
  document.getElementById('sidebarToggle')?.addEventListener('click', () => {
    if (window.innerWidth <= 820) sidebar?.classList.toggle('open');
    else sidebar?.classList.toggle('collapsed');
  });

  document.getElementById('logoutButton')?.addEventListener('click', () => {
    clearSession();
    location.href = 'index.html';
  });

  const darkToggle = document.getElementById('darkModeToggle');
  if (localStorage.getItem('pms_dark_mode') === '1') document.body.classList.add('dark');
  darkToggle?.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('pms_dark_mode', document.body.classList.contains('dark') ? '1' : '0');
  });

  const pendingToast = localStorage.getItem('pms_pending_toast');
  if (pendingToast) {
    localStorage.removeItem('pms_pending_toast');
    toast(pendingToast, 'warning');
  }

  return user;
}

function toast(message, type = 'success') {
  const root = document.getElementById('toast-root') || document.body;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(16px)';
    setTimeout(() => el.remove(), 250);
  }, 3200);
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }[char]));
}

function formatCurrency(value) {
  return `Rs. ${Number(value || 0).toFixed(2)}`;
}

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function debounce(fn, wait = 350) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

function showLoader(container, message = 'Loading...') {
  container.innerHTML = `<div class="empty-state"><span class="loader"><span class="spinner"></span>${message}</span></div>`;
}

function openModal(id) {
  document.getElementById(id)?.classList.add('show');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('show');
}

document.addEventListener('click', (event) => {
  const closeTarget = event.target.closest('[data-close-modal]');
  if (closeTarget) closeModal(closeTarget.dataset.closeModal);
  if (event.target.classList.contains('modal')) event.target.classList.remove('show');
});

function downloadCSV(filename, rows) {
  if (!rows.length) {
    toast('No rows to export.', 'warning');
    return;
  }
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(',')].concat(rows.map((row) => headers.map((header) => `"${String(row[header] ?? '').replace(/"/g, '""')}"`).join(','))).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
