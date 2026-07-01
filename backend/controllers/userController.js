const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');

function validateRole(role) {
  return ['admin', 'staff'].includes(role);
}

function activeValue(value) {
  if (value === true || value === 1 || value === '1' || value === 'true') return 1;
  return 0;
}

async function listUsers(req, res) {
  const users = await userModel.listUsers(req.query.search || '');
  return res.json({ data: users });
}

async function createUser(req, res) {
  const fullName = (req.body.full_name || req.body.fullName || '').trim();
  const username = (req.body.username || '').trim();
  const password = req.body.password || '';
  const role = req.body.role || 'staff';

  if (!fullName || !username || !password) {
    return res.status(400).json({ message: 'Full name, username, and password are required.' });
  }
  if (!validateRole(role)) return res.status(400).json({ message: 'Invalid role.' });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await userModel.createUser({
    full_name: fullName,
    username,
    password_hash: passwordHash,
    role,
    is_active: req.body.is_active === undefined && req.body.isActive === undefined ? 1 : activeValue(req.body.is_active ?? req.body.isActive)
  });
  return res.status(201).json({ message: 'User created.', data: user });
}

async function updateUser(req, res) {
  const data = {};

  if (req.body.full_name !== undefined || req.body.fullName !== undefined) {
    data.full_name = (req.body.full_name || req.body.fullName || '').trim();
  }
  if (req.body.username !== undefined) {
    data.username = (req.body.username || '').trim();
  }
  if (req.body.role !== undefined) {
    if (!validateRole(req.body.role)) return res.status(400).json({ message: 'Invalid role.' });
    data.role = req.body.role;
  }
  if (req.body.is_active !== undefined || req.body.isActive !== undefined) {
    data.is_active = activeValue(req.body.is_active ?? req.body.isActive);
  }
  if (req.body.password) {
    data.password_hash = await bcrypt.hash(req.body.password, 10);
  }

  if (data.full_name === '' || data.username === '') {
    return res.status(400).json({ message: 'Full name and username cannot be empty.' });
  }

  const user = await userModel.updateUser(req.params.id, data);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  return res.json({ message: 'User updated.', data: user });
}

async function setUserStatus(req, res) {
  const nextStatus = activeValue(req.body.is_active ?? req.body.isActive);
  if (String(req.params.id) === String(req.user.id) && nextStatus === 0) {
    return res.status(400).json({ message: 'You cannot deactivate your own account while logged in.' });
  }
  const user = await userModel.updateUser(req.params.id, { is_active: nextStatus });
  return res.json({ message: 'User status updated.', data: user });
}

async function deactivateUser(req, res) {
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ message: 'You cannot deactivate your own account while logged in.' });
  }
  const user = await userModel.deactivateUser(req.params.id);
  return res.json({ message: 'User deactivated.', data: user });
}

module.exports = { listUsers, createUser, updateUser, setUserStatus, deactivateUser };
