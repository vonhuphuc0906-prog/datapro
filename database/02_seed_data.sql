-- 1. Tài khoản mẫu (admin, staff, customer)
INSERT INTO users (full_name, email, password_hash, role) VALUES
('Quan Tri Vien Demo', 'admin@shop.local', '$2a$10$lA4xDDj0W45/I8kog62rD.bI0z.Sc4wFLLJMzojV4Zb6QW5rr/NuG', 'ADMIN'),
('Nhan Vien Ban Hang 01', 'staff01@shop.local', '$2a$10$lA4xDDj0W45/I8kog62rD.bI0z.Sc4wFLLJMzojV4Zb6QW5rr/NuG', 'STAFF'),
('Khach Hang Demo 01', 'khach01@shop.local', '$2a$10$lA4xDDj0W45/I8kog62rD.bI0z.Sc4wFLLJMzojV4Zb6QW5rr/NuG', 'CUSTOMER'),
('Khach Hang Demo 02', 'khach02@shop.local', '$2a$10$lA4xDDj0W45/I8kog62rD.bI0z.Sc4wFLLJMzojV4Zb6QW5rr/NuG', 'CUSTOMER');

-- 2. Danh mục sản phẩm
INSERT INTO categories (name, description) VALUES
('Ban phim & Chuot', 'Thiet bi dieu khien may tinh va phu kien go phim'),
('Am thanh', 'Tai nghe, loa de ban va micro'),
('Man hinh & Gia do', 'Man hinh may tinh, arm man hinh va ke de ban'),
('Phu kien cap & Sac', 'Cap ket noi, cu sac nhanh va hub chuyen doi');

-- 3. Sản phẩm mẫu
INSERT INTO products (category_id, sku, name, description, price, stock) VALUES
(1, 'SP-0001', 'Ban phim co 75% Wireless', 'Hot-swap, ket noi 3 mode, switch linear', 1250000, 30),
(1, 'SP-0002', 'Chuot khong day Ergonomic', 'Cam bien 26000 DPI, pin sac USB-C', 690000, 45),
(2, 'SP-0003', 'Tai nghe chup tai Studio', 'Am thanh trung thuc, dem tai mem', 1490000, 20),
(2, 'SP-0004', 'Loa thanh mini Bluetooth', 'Cong suat 20W, gon nhe cho ban lam viec', 550000, 35),
(3, 'SP-0005', 'Gia do man hinh don', 'Tai trong toi da 9kg, xoay linh hoat', 420000, 50),
(4, 'SP-0006', 'Hub USB-C 7 cong', 'Ho tro HDMI 4K, PD 100W, dau doc the', 780000, 25);

-- 4. Khách hàng mẫu (dữ liệu giả)
INSERT INTO customers (user_id, full_name, phone, email, address) VALUES
(3, 'Tran Minh Sample', '0900000101', 'khach01@shop.local', '100 Duong Mau 1, Q.1, TP.HCM'),
(4, 'Le Thi Sample', '0900000102', 'khach02@shop.local', '200 Duong Mau 2, Q.7, TP.HCM'),
(NULL, 'Pham Van Demo', '0900000103', 'demo03@shop.local', '300 Duong Mau 3, TP. Thu Duc, TP.HCM'),
(NULL, 'Vo Hoang Demo', '0900000104', 'demo04@shop.local', '400 Duong Mau 4, Q.10, TP.HCM');

-- 5. Đơn hàng mẫu
INSERT INTO orders (customer_id, created_by, order_code, status, total_amount, note) VALUES
(14, 2, 'ORD-2026-0001', 'COMPLETED', 1940000, 'Giao gio hanh chinh'),
(15, 2, 'ORD-2026-0002', 'CONFIRMED', 1490000, 'Goi truoc khi giao'),
(16, 1, 'ORD-2026-0003', 'PENDING', 1200000, 'Kiem tra hang truoc khi nhan');
-- 6. Chi tiết đơn hàng
INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
(1, 1, 1, 1250000),
(1, 2, 1, 690000),
(2, 3, 1, 1490000),
(3, 4, 1, 550000),
(3, 2, 1, 650000);
