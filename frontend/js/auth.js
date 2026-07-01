document.addEventListener('DOMContentLoaded', () => {
  if (getToken() && getCurrentUser()) {
    location.href = 'dashboard.html';
    return;
  }

  const pendingToast = localStorage.getItem('pms_pending_toast');
  if (pendingToast) {
    localStorage.removeItem('pms_pending_toast');
    toast(pendingToast, 'warning');
  }

  const form = document.getElementById('loginForm');
  const button = document.getElementById('loginButton');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    button.innerHTML = '<span class="spinner"></span> Logging in...';

    try {
      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value;
      const result = await apiFetch('/auth/login', { method: 'POST', body: { username, password } });
      setSession(result.token, result.user);
      location.href = 'dashboard.html';
    } catch (error) {
      toast(error.message, 'error');
      button.disabled = false;
      button.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Login';
    }
  });
});
