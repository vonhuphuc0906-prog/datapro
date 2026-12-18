-- =====================================================================
-- PHẦN FUNCTION & PROCEDURE
-- =====================================================================

-- 1. Function: Tính tổng tiền một đơn hàng từ bảng order_items
CREATE OR REPLACE FUNCTION fn_calc_order_total(p_order_id INTEGER)
RETURNS NUMERIC(12, 2)
LANGUAGE plpgsql
AS $$
DECLARE
    v_total NUMERIC(12, 2);
BEGIN
    SELECT COALESCE(SUM(quantity * unit_price), 0)
    INTO v_total
    FROM order_items
    WHERE order_id = p_order_id;

    RETURN v_total;
END;
$$;

-- 2. Function: Kiểm tra số lượng tồn kho hiện tại của 1 sản phẩm
CREATE OR REPLACE FUNCTION fn_get_product_stock(p_product_id INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_stock INTEGER;
BEGIN
    SELECT stock
    INTO v_stock
    FROM products
    WHERE id = p_product_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'San pham id=% khong ton tai', p_product_id;
    END IF;

    RETURN v_stock;
END;
$$;

-- 3. Procedure: Tạo đơn hàng mới + kiểm tra & trừ tồn kho an toàn
-- p_items dạng JSONB array: '[{"product_id": 1, "quantity": 2}, ...]'
CREATE OR REPLACE PROCEDURE sp_create_order(
    IN p_customer_id INTEGER,
    IN p_created_by INTEGER,
    IN p_note TEXT,
    IN p_items JSONB,
    OUT p_order_id INTEGER,
    OUT p_order_code VARCHAR(30)
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_item JSONB;
    v_product_id INTEGER;
    v_quantity INTEGER;
    v_price NUMERIC(12, 2);
    v_stock INTEGER;
    v_product_name VARCHAR(180);
    v_total NUMERIC(12, 2) := 0;
BEGIN
    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Danh sach san pham trong don hang khong duoc rong';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM customers WHERE id = p_customer_id) THEN
        RAISE EXCEPTION 'Khach hang id=% khong ton tai', p_customer_id;
    END IF;

    p_order_code := 'ORD-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD-HH24MISS') || '-' || FLOOR(RANDOM() * 900 + 100)::TEXT;

    INSERT INTO orders (customer_id, created_by, order_code, status, total_amount, note)
    VALUES (p_customer_id, p_created_by, p_order_code, 'PENDING', 0, p_note)
    RETURNING id INTO p_order_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_product_id := (v_item ->> 'product_id')::INTEGER;
        v_quantity := (v_item ->> 'quantity')::INTEGER;

        IF v_quantity IS NULL OR v_quantity <= 0 THEN
            RAISE EXCEPTION 'So luong san pham id=% phai lon hon 0', v_product_id;
        END IF;

        SELECT name, price, stock
        INTO v_product_name, v_price, v_stock
        FROM products
        WHERE id = v_product_id AND is_active = TRUE
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'San pham id=% khong ton tai hoac da ngung ban', v_product_id;
        END IF;

        IF v_stock < v_quantity THEN
            RAISE EXCEPTION 'San pham "%" chi con % ton kho, khong du %', v_product_name, v_stock, v_quantity;
        END IF;

        INSERT INTO order_items (order_id, product_id, quantity, unit_price)
        VALUES (p_order_id, v_product_id, v_quantity, v_price);

        UPDATE products
        SET stock = stock - v_quantity
        WHERE id = v_product_id;

        v_total := v_total + (v_price * v_quantity);
    END LOOP;

    UPDATE orders
    SET total_amount = v_total
    WHERE id = p_order_id;
END;
$$;

-- 4. Procedure: Nhập thêm tồn kho cho sản phẩm
CREATE OR REPLACE PROCEDURE sp_restock_product(
    IN p_product_id INTEGER,
    IN p_add_qty INTEGER,
    OUT p_new_stock INTEGER
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_add_qty IS NULL OR p_add_qty <= 0 THEN
        RAISE EXCEPTION 'So luong nhap kho phai lon hon 0';
    END IF;

    UPDATE products
    SET stock = stock + p_add_qty
    WHERE id = p_product_id
    RETURNING stock INTO p_new_stock;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'San pham id=% khong ton tai', p_product_id;
    END IF;
END;
$$;

-- 5. Procedure: Cập nhật trạng thái đơn hàng theo luồng hợp lệ
CREATE OR REPLACE PROCEDURE sp_update_order_status(
    IN p_order_id INTEGER,
    IN p_new_status VARCHAR(20)
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_current_status VARCHAR(20);
BEGIN
    SELECT status INTO v_current_status
    FROM orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Don hang id=% khong ton tai', p_order_id;
    END IF;

    IF v_current_status = 'COMPLETED' AND p_new_status <> 'COMPLETED' THEN
        RAISE EXCEPTION 'Don hang da hoan tat (COMPLETED), khong the doi trang thai sang %', p_new_status;
    END IF;

    IF v_current_status = 'CANCELLED' AND p_new_status <> 'CANCELLED' THEN
        RAISE EXCEPTION 'Don hang da huy (CANCELLED), khong the kich hoat lai';
    END IF;

    UPDATE orders
    SET status = p_new_status
    WHERE id = p_order_id;
END;
$$;
