const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

async function findAllUsers(search = '') {
  const trimmed = String(search || '').trim();
  const params = [];
  let sql = `
    SELECT id, full_name, email, role, created_at
    FROM users
  `;

  if (trimmed) {
    params.push(`%${trimmed}%`);
    sql += ` WHERE full_name ILIKE $1 OR email ILIKE $1 OR role ILIKE $1`;
  }

  sql += ` ORDER BY id ASC`;

  const result = await pool.query(sql, params);
  return result.rows;
}

async function findUserById(id) {
  const result = await pool.query(
    `SELECT id, full_name, email, role, created_at FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function createUserRecord({ fullName, email, password, role = 'ADMIN' }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, full_name, email, role, created_at`,
    [fullName, email.trim().toLowerCase(), passwordHash, role]
  );
  return result.rows[0];
}

async function updateUserRecord(id, { fullName, email, role, password }) {
  const existingRes = await pool.query(
    `SELECT id, full_name, email, role, password_hash FROM users WHERE id = $1`,
    [id]
  );

  if (existingRes.rows.length === 0) {
    return null;
  }

  const current = existingRes.rows[0];
  const nextFullName = fullName ?? current.full_name;
  const nextEmail = email ?? current.email;
  const nextRole = role ?? current.role;
  const nextPasswordHash = password
    ? await bcrypt.hash(password, 10)
    : current.password_hash;

  const result = await pool.query(
    `UPDATE users
     SET full_name = $1, email = $2, role = $3, password_hash = $4
     WHERE id = $5
     RETURNING id, full_name, email, role, created_at`,
    [nextFullName, nextEmail, nextRole, nextPasswordHash, id]
  );

  return result.rows[0];
}

async function deleteUserRecord(id) {
  const result = await pool.query(
    `DELETE FROM users WHERE id = $1 RETURNING id`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  findAllUsers,
  findUserById,
  createUserRecord,
  updateUserRecord,
  deleteUserRecord,
};
