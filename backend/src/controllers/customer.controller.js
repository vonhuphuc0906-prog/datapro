const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

// Whitelist cột được phép sắp xếp
const CUSTOMER_SORT_FIELDS = {
  id: 'id',
  full_name: 'full_name',
  phone: 'phone',
  created_at: 'created_at',
};

// ================= PUBLIC: ĐĂNG KÝ / ĐĂNG NHẬP CUSTOMER =================

async function registerCustomer(req, res, next) {
  try {
    const { fullName, phone, email, address, password } = req.body;
    if (!fullName || !phone || !address || !password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Can nhap day du fullName, phone, address va password (>= 6 ky tu)',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO customers (full_name, phone, email, address, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, full_name, phone, email, address, created_at`,
      [
        String(fullName).trim(),
        String(phone).trim(),
        email ? String(email).trim().toLowerCase() : null,
        String(address).trim(),
        passwordHash,
      ]
    );

    const customer = result.rows[0];
    const token = jwt.sign(
      { id: customer.id, role: 'CUSTOMER', phone: customer.phone, email: customer.email },
      process.env.JWT_SECRET || 'dev_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    return res.status(201).json({
      success: true,
      message: 'Dang ky khach hang thanh cong',
      token,
      customer,
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'So dien thoai hoac email da duoc su dung',
      });
    }
    return next(err);
  }
}

async function loginCustomer(req, res, next) {
  try {
    const { phone, email, password } = req.body;
    const identifier = phone || email;
    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui long nhap phone (hoac email) va password',
      });
    }

    const result = await pool.query(
      `SELECT id, full_name, phone, email, address, password_hash, is_active
       FROM customers
       WHERE phone = $1 OR email = $1
       LIMIT 1`,
      [String(identifier).trim()]
    );

    const customer = result.rows[0];
    if (!customer || !customer.is_active || !customer.password_hash) {
      return res.status(401).json({
        success: false,
        message: 'Thong tin dang nhap khong dung',
      });
    }

    const isValid = await bcrypt.compare(password, customer.password_hash);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Thong tin dang nhap khong dung',
      });
    }

    const token = jwt.sign(
      { id: customer.id, role: 'CUSTOMER', phone: customer.phone, email: customer.email },
      process.env.JWT_SECRET || 'dev_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    return res.status(200).json({
      success: true,
      message: 'Dang nhap thanh cong',
      token,
      customer: {
        id: customer.id,
        fullName: customer.full_name,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// ================= ADMIN: CRUD CUSTOMER =================

async function getCustomers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = (req.query.search || '').trim();
    const sortCol = CUSTOMER_SORT_FIELDS[req.query.sort] || 'id';
    const sortDir = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const params = [];
    let whereSql = '';
    if (search) {
      params.push(`%${search}%`);
      whereSql = `WHERE full_name ILIKE $1 OR phone ILIKE $1 OR COALESCE(email, '') ILIKE $1`;
    }

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM customers ${whereSql}`,
      params
    );

    params.push(limit, offset);
    const dataRes = await pool.query(
      `SELECT id, full_name, phone, email, address, created_at
       FROM customers
       ${whereSql}
       ORDER BY ${sortCol} ${sortDir}
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return res.status(200).json({
      success: true,
      items: dataRes.rows,
      pagination: {
        page,
        limit,
        total: countRes.rows[0].total,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getCustomerById(req, res, next) {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `SELECT id, full_name, phone, email, address, created_at
       FROM customers WHERE id = $1`,
      [id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Khong tim thay khach hang' });
    }
    return res.status(200).json({ success: true, data: result.rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function createCustomer(req, res, next) {
  try {
    const { fullName, phone, email, address } = req.body;
    if (!fullName || !phone || !address) {
      return res.status(400).json({
        success: false,
        message: 'Can nhap day du fullName, phone va address',
      });
    }

    const result = await pool.query(
      `INSERT INTO customers (full_name, phone, email, address)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, phone, email, address, created_at`,
      [
        String(fullName).trim(),
        String(phone).trim(),
        email ? String(email).trim() : null,
        String(address).trim(),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Them khach hang thanh cong',
      data: result.rows[0],
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'So dien thoai da duoc su dung',
      });
    }
    return next(err);
  }
}

async function updateCustomer(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { fullName, phone, email, address } = req.body;
    if (!fullName || !phone || !address) {
      return res.status(400).json({
        success: false,
        message: 'Can nhap day du fullName, phone va address',
      });
    }

    const result = await pool.query(
      `UPDATE customers
       SET full_name = $1, phone = $2, email = $3, address = $4
       WHERE id = $5
       RETURNING id, full_name, phone, email, address, created_at`,
      [
        String(fullName).trim(),
        String(phone).trim(),
        email !== undefined ? email : null,
        String(address).trim(),
        id,
      ]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Khong tim thay khach hang' });
    }

    return res.status(200).json({
      success: true,
      message: 'Cap nhat khach hang thanh cong',
      data: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteCustomer(req, res, next) {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `DELETE FROM customers WHERE id = $1 RETURNING id`,
      [id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Khong tim thay khach hang' });
    }

    return res.status(200).json({
      success: true,
      message: 'Xoa khach hang thanh cong',
    });
  } catch (err) {
    return next(err);
  }
}

// ================= CUSTOMER TỰ XEM/SỬA HỒ SƠ =================

async function getMyCustomer(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT id, full_name, phone, email, address, created_at
       FROM customers WHERE id = $1`,
      [req.user.id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Ban chua co ho so khach hang' });
    }
    return res.status(200).json({ success: true, data: result.rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function updateMyCustomer(req, res, next) {
  try {
    const { fullName, phone, email, address } = req.body;
    if (!fullName || !phone || !address) {
      return res.status(400).json({
        success: false,
        message: 'Can nhap day du fullName, phone va address',
      });
    }

    const result = await pool.query(
      `UPDATE customers
       SET full_name = $1, phone = $2, email = $3, address = $4
       WHERE id = $5
       RETURNING id, full_name, phone, email, address, created_at`,
      [
        String(fullName).trim(),
        String(phone).trim(),
        email ? String(email).trim() : null,
        String(address).trim(),
        req.user.id,
      ]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Ban chua co ho so khach hang' });
    }

    return res.status(200).json({
      success: true,
      message: 'Cap nhat ho so thanh cong',
      data: result.rows[0],
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'So dien thoai nay da duoc su dung',
      });
    }
    return next(err);
  }
}

module.exports = {
  // public
  registerCustomer,
  loginCustomer,
  // customer self
  getMyCustomer,
  updateMyCustomer,
  // admin CRUD
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};
