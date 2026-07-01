const db = require('../config/db');

const safeUserFields = `
  id,
  full_name AS fullName,
  username,
  role,
  is_active AS isActive,
  created_at AS createdAt
`;

async function findByUsername(username) {
  const [rows] = await db.execute(
    `SELECT ${safeUserFields}, password_hash AS passwordHash FROM users WHERE username = ? LIMIT 1`,
    [username]
  );
  return rows[0];
}

async function findById(id) {
  const [rows] = await db.execute(`SELECT ${safeUserFields} FROM users WHERE id = ? LIMIT 1`, [id]);
  return rows[0];
}

async function listUsers(search = '') {
  const like = `%${search}%`;
  const [rows] = await db.execute(
    `SELECT ${safeUserFields}
     FROM users
     WHERE full_name LIKE ? OR username LIKE ? OR role LIKE ?
     ORDER BY created_at DESC`,
    [like, like, like]
  );
  return rows;
}

async function createUser(user) {
  const [result] = await db.execute(
    `INSERT INTO users (full_name, username, password_hash, role, is_active)
     VALUES (?, ?, ?, ?, ?)`,
    [user.full_name, user.username, user.password_hash, user.role, user.is_active]
  );
  return findById(result.insertId);
}

async function updateUser(id, data) {
  const fields = [];
  const values = [];
  const allowed = ['full_name', 'username', 'password_hash', 'role', 'is_active'];

  allowed.forEach((field) => {
    if (data[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(data[field]);
    }
  });

  if (fields.length === 0) return findById(id);

  values.push(id);
  await db.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
  return findById(id);
}

async function deactivateUser(id) {
  await db.execute('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
  return findById(id);
}

module.exports = { findByUsername, findById, listUsers, createUser, updateUser, deactivateUser };
