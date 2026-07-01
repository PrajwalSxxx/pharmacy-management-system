const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

function publicUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    role: user.role,
    isActive: user.isActive
  };
}

async function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }

  const user = await userModel.findByUsername(username.trim());
  if (!user || !user.isActive) {
    return res.status(401).json({ message: 'Invalid username or password.' });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid username or password.' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role, fullName: user.fullName },
    process.env.JWT_SECRET || 'local_demo_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  return res.json({ message: 'Login successful.', token, user: publicUser(user) });
}

async function me(req, res) {
  const user = await userModel.findById(req.user.id);
  if (!user || !user.isActive) {
    return res.status(401).json({ message: 'User is inactive or not found.' });
  }
  return res.json({ user: publicUser(user) });
}

module.exports = { login, me };
