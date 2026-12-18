-- 1. Báo cáo doanh thu theo danh mục & khoảng thời gian (JOIN + GROUP BY) 123456789123456789123456789123456789
SELECT
    c.id AS category_id,
    c.name AS category_name,
    COUNT(DISTINCT o.id) AS total_orders,
    COALESCE(SUM(oi.quantity), 0) AS total_items_sold,
    COALESCE(SUM(oi.line_total), 0) AS total_revenue
FROM categories c
LEFT JOIN products p ON p.category_id = c.id
LEFT JOIN order_items oi ON oi.product_id = p.id
LEFT JOIN orders o ON o.id = oi.order_id
    AND o.status <> 'CANCELLED'
    AND o.created_at >= COALESCE($1::TIMESTAMP, '1970-01-01'::TIMESTAMP)
    AND o.created_at < COALESCE($2::TIMESTAMP, '2100-01-01'::TIMESTAMP)
GROUP BY c.id, c.name
ORDER BY total_revenue DESC;
-- 2. Báo cáo top sản phẩm bán chạy (JOIN + GROUP BY)
SELECT
    p.id AS product_id,
    p.sku,
    p.name AS product_name,
    c.name AS category_name,
    COALESCE(SUM(oi.quantity), 0) AS quantity_sold,
    COALESCE(SUM(oi.line_total), 0) AS revenue
FROM products p
JOIN categories c ON c.id = p.category_id
JOIN order_items oi ON oi.product_id = p.id
JOIN orders o ON o.id = oi.order_id
WHERE o.status <> 'CANCELLED'
  AND o.created_at >= COALESCE($1::TIMESTAMP, '1970-01-01'::TIMESTAMP)
  AND o.created_at < COALESCE($2::TIMESTAMP, '2100-01-01'::TIMESTAMP)
GROUP BY p.id, p.sku, p.name, c.name
ORDER BY quantity_sold DESC, revenue DESC
LIMIT COALESCE($3::INTEGER, 5);
-- 3. Báo cáo chi tiêu theo khách hàng (JOIN + GROUP BY)
SELECT
    cu.id AS customer_id,
    cu.full_name,
    cu.phone,
    COUNT(o.id) AS order_count,
    COALESCE(SUM(o.total_amount), 0) AS total_spent
FROM customers cu
LEFT JOIN orders o ON o.customer_id = cu.id AND o.status <> 'CANCELLED'
GROUP BY cu.id, cu.full_name, cu.phone
ORDER BY total_spent DESC;

-- 4. Báo cáo doanh thu theo ngày (JOIN + GROUP BY)
SELECT
    DATE(o.created_at) AS order_date,
    COUNT(DISTINCT o.id) AS total_orders,
    COALESCE(SUM(oi.quantity), 0) AS total_items_sold,
    COALESCE(SUM(o.total_amount), 0) AS daily_revenue
FROM orders o
LEFT JOIN order_items oi ON oi.order_id = o.id
WHERE o.status <> 'CANCELLED'
  AND o.created_at >= COALESCE($1::TIMESTAMP, '1970-01-01'::TIMESTAMP)
  AND o.created_at < COALESCE($2::TIMESTAMP, '2100-01-01'::TIMESTAMP)
GROUP BY DATE(o.created_at)
ORDER BY order_date DESC;

-- 5. Báo cáo sản phẩm sắp hết hàng (JOIN + lọc ngưỡng tồn kho)
SELECT
    p.id AS product_id,
    p.sku,
    p.name AS product_name,
    c.name AS category_name,
    p.stock
FROM products p
JOIN categories c ON c.id = p.category_id
WHERE p.is_active = TRUE
  AND p.stock <= COALESCE($1::INTEGER, 10)
ORDER BY p.stock ASC, p.name ASC;
