const { pool } = require('../config/db');

async function getRevenueReport(req, res, next) {
  try {
    const fromDate = req.query.from || null;
    const toDate = req.query.to || null;

    const result = await pool.query(
      `SELECT
          c.id AS category_id,
          c.name AS category_name,
          COUNT(DISTINCT o.id)::int AS total_orders,
          COALESCE(SUM(oi.quantity), 0)::int AS total_items_sold,
          COALESCE(SUM(oi.line_total), 0)::numeric(12,2) AS total_revenue
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN order_items oi ON oi.product_id = p.id
       LEFT JOIN orders o ON o.id = oi.order_id
         AND o.status <> 'CANCELLED'
         AND o.created_at >= COALESCE($1::TIMESTAMP, '1970-01-01'::TIMESTAMP)
         AND o.created_at < COALESCE($2::TIMESTAMP, '2100-01-01'::TIMESTAMP)
       GROUP BY c.id, c.name
       ORDER BY total_revenue DESC`,
      [fromDate, toDate]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

async function getTopProductsReport(req, res, next) {
  try {
    const fromDate = req.query.from || null;
    const toDate = req.query.to || null;
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 5));

    const result = await pool.query(
      `SELECT
          p.id AS product_id,
          p.sku,
          p.name AS product_name,
          c.name AS category_name,
          COALESCE(SUM(oi.quantity), 0)::int AS quantity_sold,
          COALESCE(SUM(oi.line_total), 0)::numeric(12,2) AS revenue
       FROM products p
       JOIN categories c ON c.id = p.category_id
       JOIN order_items oi ON oi.product_id = p.id
       JOIN orders o ON o.id = oi.order_id
       WHERE o.status <> 'CANCELLED'
         AND o.created_at >= COALESCE($1::TIMESTAMP, '1970-01-01'::TIMESTAMP)
         AND o.created_at < COALESCE($2::TIMESTAMP, '2100-01-01'::TIMESTAMP)
       GROUP BY p.id, p.sku, p.name, c.name
       ORDER BY quantity_sold DESC, revenue DESC
       LIMIT $3`,
      [fromDate, toDate, limit]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

async function getCustomerSpendingReport(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
          cu.id AS customer_id,
          cu.full_name,
          cu.phone,
          COUNT(o.id)::int AS order_count,
          COALESCE(SUM(o.total_amount), 0)::numeric(12,2) AS total_spent
       FROM customers cu
       LEFT JOIN orders o ON o.customer_id = cu.id AND o.status <> 'CANCELLED'
       GROUP BY cu.id, cu.full_name, cu.phone
       ORDER BY total_spent DESC`
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

async function getDailyRevenueReport(req, res, next) {
  try {
    const fromDate = req.query.from || null;
    const toDate = req.query.to || null;

    const result = await pool.query(
      `SELECT
          DATE(o.created_at) AS order_date,
          COUNT(DISTINCT o.id)::int AS total_orders,
          COALESCE(SUM(oi.quantity), 0)::int AS total_items_sold,
          COALESCE(SUM(o.total_amount), 0)::numeric(12,2) AS daily_revenue
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.status <> 'CANCELLED'
         AND o.created_at >= COALESCE($1::TIMESTAMP, '1970-01-01'::TIMESTAMP)
         AND o.created_at < COALESCE($2::TIMESTAMP, '2100-01-01'::TIMESTAMP)
       GROUP BY DATE(o.created_at)
       ORDER BY order_date DESC`,
      [fromDate, toDate]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

async function getLowStockReport(req, res, next) {
  try {
    const threshold = Math.max(0, Number(req.query.threshold) || 10);

    const result = await pool.query(
      `SELECT
          p.id AS product_id,
          p.sku,
          p.name AS product_name,
          c.name AS category_name,
          p.stock
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = TRUE
         AND p.stock <= $1
       ORDER BY p.stock ASC, p.name ASC`,
      [threshold]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getRevenueReport,
  getTopProductsReport,
  getCustomerSpendingReport,
  getDailyRevenueReport,
  getLowStockReport,
};
