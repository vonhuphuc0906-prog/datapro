-- 1. Báo cáo doanh thu theo danh mục & khoảng thời gian (JOIN + GROUP BY)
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
