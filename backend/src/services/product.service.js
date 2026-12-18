const { pool } = require('../config/db');

async function listProducts({ page = 1, limit = 10, search = '', categoryId }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['p.is_active = TRUE'];
  const params = [];

  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`);
  }

  if (categoryId) {
    params.push(Number(categoryId));
    conditions.push(`p.category_id = $${params.length}`);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS total FROM products p ${whereClause}`,
    params
  );

  params.push(safeLimit, offset);
  const dataRes = await pool.query(
    `SELECT p.id, p.category_id, c.name AS category_name, p.sku, p.name,
            p.description, p.price, p.stock, p.is_active, p.image_url,
            p.created_at, p.updated_at
     FROM products p
     JOIN categories c ON c.id = p.category_id
     ${whereClause}
     ORDER BY p.id DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    items: dataRes.rows,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: countRes.rows[0].total,
    },
  };
}

async function createProduct({ categoryId, sku, name, description, price, stock, imageUrl }) {
  const result = await pool.query(
    `INSERT INTO products (category_id, sku, name, description, price, stock, image_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      Number(categoryId),
      sku.trim(),
      name.trim(),
      description || null,
      Number(price),
      Number(stock ?? 0),
      imageUrl || null,
    ]
  );
  return result.rows[0];
}

async function getProductById(id) {
  const result = await pool.query(
    `SELECT p.id, p.category_id, c.name AS category_name, p.sku, p.name,
            p.description, p.price, p.stock, p.is_active, p.image_url,
            p.created_at, p.updated_at
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1`,
    [Number(id)]
  );
  return result.rows[0] || null;
}

async function deleteProduct(id) {
  const result = await pool.query(
    `UPDATE products
     SET is_active = FALSE, updated_at = NOW()
     WHERE id = $1 AND is_active = TRUE
     RETURNING id, sku, name, is_active, updated_at`,
    [Number(id)]
  );
  return result.rows[0] || null;
}

module.exports = { listProducts, getProductById, createProduct, deleteProduct };
