let users = [];

document.addEventListener('DOMContentLoaded', () => {
  initLayout('users', ['admin']);
  bindUserEvents();
  loadUsers();
});

function bindUserEvents() {
  document.getElementById('userSearch').addEventListener('input', debounce(loadUsers));
  document.getElementById('addUserBtn').addEventListener('click', openAddUser);
  document.getElementById('userForm').addEventListener('submit', saveUser);
}

async function loadUsers() {
  const body = document.getElementById('userTableBody');
  body.innerHTML = '<tr><td colspan="6"><span class="loader"><span class="spinner"></span> Loading users...</span></td></tr>';
  try {
    const search = document.getElementById('userSearch').value.trim();
    const { data } = await apiFetch(`/users?search=${encodeURIComponent(search)}`);
    users = data;
    renderUsers();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function renderUsers() {
  const body = document.getElementById('userTableBody');
  if (!users.length) {
    body.innerHTML = '<tr><td colspan="6">No users found.</td></tr>';
    return;
  }
  body.innerHTML = users.map((user) => `
    <tr>
      <td><strong>${escapeHTML(user.fullName)}</strong></td>
      <td>${escapeHTML(user.username)}</td>
      <td><span class="badge info">${user.role === 'admin' ? 'Admin' : 'Staff'}</span></td>
      <td><span class="badge ${user.isActive ? 'success' : 'danger'}">${user.isActive ? 'Active' : 'Inactive'}</span></td>
      <td>${formatDate(user.createdAt)}</td>
      <td><div class="actions"><button class="btn secondary small" onclick="editUser(${user.id})"><i class="fa-solid fa-pen"></i></button><button class="btn ${user.isActive ? 'danger' : 'success'} small" onclick="setStatus(${user.id}, ${user.isActive ? 0 : 1})">${user.isActive ? 'Deactivate' : 'Activate'}</button></div></td>
    </tr>
  `).join('');
}

function openAddUser() {
  document.getElementById('userModalTitle').textContent = 'Add User';
  document.getElementById('userForm').reset();
  document.getElementById('userId').value = '';
  document.getElementById('password').placeholder = 'Required for new user';
  openModal('userModal');
}

function editUser(id) {
  const user = users.find((item) => item.id === id);
  if (!user) return;
  document.getElementById('userModalTitle').textContent = 'Edit User';
  document.getElementById('userId').value = user.id;
  document.getElementById('fullName').value = user.fullName;
  document.getElementById('username').value = user.username;
  document.getElementById('password').value = '';
  document.getElementById('password').placeholder = 'Leave blank to keep old password';
  document.getElementById('role').value = user.role;
  document.getElementById('isActive').value = user.isActive ? '1' : '0';
  openModal('userModal');
}

async function saveUser(event) {
  event.preventDefault();
  const id = document.getElementById('userId').value;
  const password = document.getElementById('password').value;

  if (!id && !password) {
    toast('Password is required for a new user.', 'error');
    return;
  }

  const payload = {
    fullName: document.getElementById('fullName').value.trim(),
    username: document.getElementById('username').value.trim(),
    role: document.getElementById('role').value,
    is_active: Number(document.getElementById('isActive').value)
  };
  if (password) payload.password = password;

  if (!payload.fullName || !payload.username) {
    toast('Full name and username are required.', 'error');
    return;
  }

  try {
    await apiFetch(id ? `/users/${id}` : '/users', { method: id ? 'PUT' : 'POST', body: payload });
    closeModal('userModal');
    toast(id ? 'User updated.' : 'User created.');
    loadUsers();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function setStatus(id, isActive) {
  const action = isActive ? 'activate' : 'deactivate';
  if (!confirm(`Are you sure you want to ${action} this user?`)) return;
  try {
    await apiFetch(`/users/${id}/status`, { method: 'PATCH', body: { is_active: Number(isActive) } });
    toast(`User ${action}d.`);
    loadUsers();
  } catch (error) {
    toast(error.message, 'error');
  }
}
