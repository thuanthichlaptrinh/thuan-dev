-- Dữ liệu mẫu cho chủ đề Cơ sở dữ liệu: một cửa hàng online nhỏ.
-- Chạy lại file này bất cứ lúc nào để đưa dữ liệu về ban đầu.
DROP TABLE IF EXISTS order_items, orders, customers, products, categories CASCADE;

CREATE TABLE categories (
  id   integer PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE products (
  id          integer PRIMARY KEY,
  category_id integer NOT NULL REFERENCES categories (id),
  name        text    NOT NULL,
  price       integer NOT NULL CHECK (price >= 0),
  stock       integer NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

CREATE TABLE customers (
  id    integer PRIMARY KEY,
  name  text NOT NULL,
  city  text NOT NULL,
  email text UNIQUE
);

CREATE TABLE orders (
  id          integer PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  status      text    NOT NULL CHECK (status IN ('pending', 'paid', 'cancelled')),
  ordered_on  date    NOT NULL
);

CREATE TABLE order_items (
  order_id   integer NOT NULL REFERENCES orders (id),
  product_id integer NOT NULL REFERENCES products (id),
  quantity   integer NOT NULL CHECK (quantity > 0),
  unit_price integer NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (order_id, product_id)
);

INSERT INTO categories (id, name) VALUES
  (1, 'Điện thoại'),
  (2, 'Laptop'),
  (3, 'Phụ kiện'),
  (4, 'Đồng hồ');

INSERT INTO products (id, category_id, name, price, stock) VALUES
  (1,  1, 'Điện thoại Sao',      6000000,  20),
  (2,  1, 'Điện thoại Sao Plus', 9000000,  12),
  (3,  1, 'Điện thoại Mây',      4500000,  30),
  (4,  1, 'Điện thoại Nắng',     3000000,  0),
  (5,  2, 'Laptop Gió',          15000000, 8),
  (6,  2, 'Laptop Gió Pro',      25000000, 3),
  (7,  2, 'Laptop Biển',         12000000, 10),
  (8,  3, 'Tai nghe',            500000,   100),
  (9,  3, 'Chuột',               250000,   80),
  (10, 3, 'Bàn phím',            900000,   40),
  (11, 3, 'Sạc nhanh',           350000,   60),
  (12, 3, 'Ốp lưng',             100000,   0);

INSERT INTO customers (id, name, city, email) VALUES
  (1, 'An',    'Hà Nội',  'an@example.com'),
  (2, 'Bình',  'Đà Nẵng', 'binh@example.com'),
  (3, 'Chi',   'Hà Nội',  NULL),
  (4, 'Dũng',  'Cần Thơ', 'dung@example.com'),
  (5, 'Giang', 'Đà Nẵng', 'giang@example.com'),
  (6, 'Hà',    'Hà Nội',  NULL);

INSERT INTO orders (id, customer_id, status, ordered_on) VALUES
  (1,  1, 'paid',      '2026-01-05'),
  (2,  2, 'paid',      '2026-01-18'),
  (3,  1, 'paid',      '2026-02-02'),
  (4,  3, 'cancelled', '2026-02-10'),
  (5,  4, 'paid',      '2026-02-21'),
  (6,  2, 'paid',      '2026-03-03'),
  (7,  3, 'paid',      '2026-03-15'),
  (8,  1, 'paid',      '2026-03-28'),
  (9,  4, 'pending',   '2026-04-02'),
  (10, 5, 'paid',      '2026-04-11');

-- unit_price là giá lúc mua, có thể khác giá hiện tại trong products
INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
  (1,  1,  1, 6500000),
  (1,  8,  2, 500000),
  (2,  5,  1, 15000000),
  (2,  9,  1, 250000),
  (3,  2,  1, 9000000),
  (4,  6,  1, 25000000),
  (5,  3,  2, 4500000),
  (5,  11, 2, 350000),
  (6,  8,  1, 500000),
  (6,  10, 1, 900000),
  (7,  7,  1, 12000000),
  (7,  9,  2, 250000),
  (8,  6,  1, 25000000),
  (8,  10, 1, 900000),
  (9,  1,  1, 6000000),
  (10, 3,  1, 4500000),
  (10, 8,  3, 500000);
