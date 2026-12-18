const { pool } = require('../config/db');

async function listOrders({ page = 1, limit = 10, status = '', customerId }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = [];
  const params = [];

  if (status && String(status).trim()) {
    params.push(String(status).trim().toUpperCase());
    conditions.push(`o.status = $${params.length}`);
  }

  // Khach hang chi xem duoc don cua chinh minh
  if (customerId !== undefined) {
    params.push(Number(customerId));
    conditions.push(`o.customer_id = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS total FROM orders o ${whereClause}`,
    params
  );

  params.push(safeLimit, offset);
  const dataRes = await pool.query(
    `SELECT
        o.id,
        o.order_code,
        o.customer_id,
        cu.full_name AS customer_name,
        cu.phone AS customer_phone,
        o.status,
        o.total_amount,
        o.note,
        o.created_at,
        o.updated_at
     FROM orders o
     JOIN customers cu ON cu.id = o.customer_id
     ${whereClause}
     ORDER BY o.id DESC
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

async function getOrderById(orderId) {
  const id = Number(orderId);
  const orderRes = await pool.query(
    `SELECT
        o.id,
        o.order_code,
        o.customer_id,
        cu.full_name AS customer_name,
        cu.phone AS customer_phone,
        cu.address AS customer_address,
        o.status,
        o.total_amount,
        o.note,
        o.created_at,
        o.updated_at
     FROM orders o
     JOIN customers cu ON cu.id = o.customer_id
     WHERE o.id = $1`,
    [id]
  );

  if (!orderRes.rows[0]) {
    return null;
  }

  const itemsRes = await pool.query(
    `SELECT
        oi.id,
        oi.product_id,
        p.sku,
        p.name AS product_name,
        oi.quantity,
        oi.unit_price,
        oi.line_total
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = $1
     ORDER BY oi.id ASC`,
    [id]
  );

  return {
    ...orderRes.rows[0],
    items: itemsRes.rows,
  };
}

async function createOrder({ customerId, createdBy, note, items }) {
  const formattedItems = items.map((item) => ({
    product_id: Number(item.productId ?? item.product_id),
    quantity: Number(item.quantity),
  }));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `CALL sp_create_order($1::int, $2::int, $3::text, $4::jsonb, NULL, NULL)`,
      [
        Number(customerId),
        createdBy ? Number(createdBy) : null,
        note || null,
        JSON.stringify(formattedItems),
      ]
    );

    const latestOrder = await client.query(
      `SELECT id, customer_id, order_code, status, total_amount, note, created_at
       FROM orders
       ORDER BY id DESC
       LIMIT 1`
    );

    await client.query('COMMIT');
    return latestOrder.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateOrderStatus(orderId, newStatus) {
  const id = Number(orderId);
  const statusUpper = String(newStatus || '').trim().toUpperCase();

  await pool.query(`CALL sp_update_order_status($1::int, $2::varchar)`, [id, statusUpper]);

  const updated = await getOrderById(id);
  return updated;
}

async function deleteOrder(orderId) {
  const id = Number(orderId);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query(
      `SELECT id, status FROM orders WHERE id = $1 FOR UPDATE`,
      [id]
    );

    if (!existing.rows[0]) {
      await client.query('ROLLBACK');
      return false;
    }

    // Hoan ton kho neu don chua bi huy truoc khi xoa
    if (existing.rows[0].status !== 'CANCELLED') {
      await client.query(
        `UPDATE products p
         SET stock = p.stock + oi.quantity
         FROM order_items oi
         WHERE oi.order_id = $1 AND oi.product_id = p.id`,
        [id]
      );
    }

    await client.query(`DELETE FROM orders WHERE id = $1`, [id]);
    await client.query('COMMIT');
    return true;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  listOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  deleteOrder,
};
