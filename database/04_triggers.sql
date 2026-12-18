-- 1. Trigger function: Tự cập nhật cột updated_at
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION fn_set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON orders;
CREATE TRIGGER trg_orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION fn_set_updated_at();

-- 2. Trigger function: Hoàn tồn kho khi đơn hàng chuyển sang CANCELLED
CREATE OR REPLACE FUNCTION fn_restore_stock_on_cancel()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.status <> 'CANCELLED' AND NEW.status = 'CANCELLED' THEN
        UPDATE products p
        SET stock = p.stock + oi.quantity
        FROM order_items oi
        WHERE oi.order_id = NEW.id
          AND oi.product_id = p.id;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_restore_stock ON orders;
CREATE TRIGGER trg_orders_restore_stock
AFTER UPDATE OF status ON orders
FOR EACH ROW
EXECUTE FUNCTION fn_restore_stock_on_cancel();

-- 3. Trigger function: Kiểm tra số lượng và đơn giá hợp lệ trước khi thêm/sửa order_items
CREATE OR REPLACE FUNCTION fn_check_order_item_valid()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.quantity <= 0 THEN
        RAISE EXCEPTION 'So luong chi tiet don hang phai lon hon 0';
    END IF;

    IF NEW.unit_price < 0 THEN
        RAISE EXCEPTION 'Don gia chi tiet don hang khong duoc am';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_valid ON order_items;
CREATE TRIGGER trg_order_items_valid
BEFORE INSERT OR UPDATE ON order_items
FOR EACH ROW
EXECUTE FUNCTION fn_check_order_item_valid();
