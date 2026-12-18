const { pool } = require('../config/db');

async function getCategories(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = (req.query.search || '').trim();

    const params = [];
    let whereSql = '';
    if (search) {
      params.push(`%${search}%`);
      whereSql = `WHERE c.name ILIKE $1 OR COALESCE(c.description, '') ILIKE $1`;
    }

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM categories c ${whereSql}`,
      params
    );

    params.push(limit, offset);
    const dataRes = await pool.query(
      `SELECT
          c.id,
          c.name,
          c.description,
          c.created_at,
          (SELECT COUNT(*)::int
             FROM products p
            WHERE p.category_id = c.id AND p.is_active = TRUE) AS product_count
       FROM categories c
       ${whereSql}
       ORDER BY c.id ASC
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

async function getCategoryById(req, res, next) {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `SELECT
          c.id, c.name, c.description, c.created_at,
          (SELECT COUNT(*)::int
             FROM products p
            WHERE p.category_id = c.id AND p.is_active = TRUE) AS product_count
       FROM categories c
       WHERE c.id = $1`,
      [id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Khong tim thay danh muc' });
    }
    return res.status(200).json({ success: true, data: result.rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, description } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Ten danh muc khong duoc rong' });
    }

    const result = await pool.query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2)
       RETURNING id, name, description, created_at`,
      [String(name).trim(), description ? String(description).trim() : null]
    );

    return res.status(201).json({
      success: true,
      message: 'Them danh muc thanh cong',
      data: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { name, description } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Ten danh muc khong duoc rong' });
    }

    const result = await pool.query(
      `UPDATE categories
       SET name = $1, description = $2
       WHERE id = $3
       RETURNING id, name, description, created_at`,
      [String(name).trim(), description !== undefined ? description : null, id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Khong tim thay danh muc' });
    }

    return res.status(200).json({
      success: true,
      message: 'Cap nhat danh muc thanh cong',
      data: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `DELETE FROM categories WHERE id = $1 RETURNING id`,
      [id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Khong tim thay danh muc' });
    }

    return res.status(200).json({
      success: true,
      message: 'Xoa danh muc thanh cong',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
