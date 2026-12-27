-- Bảng lớn để đo tốc độ: 2 triệu đơn hàng của 100.000 khách, khoảng 160 MB kể cả index.
-- Chạy mất vài giây tới vài chục giây tùy máy.
DROP TABLE IF EXISTS big_orders;

CREATE TABLE big_orders (
  id          integer PRIMARY KEY,
  customer_id integer     NOT NULL,
  status      text        NOT NULL,
  total       integer     NOT NULL,
  created_at  timestamptz NOT NULL
);

-- setseed làm cho random() cho cùng một dãy số ở mỗi lần chạy
SELECT setseed(0.42);

INSERT INTO big_orders (id, customer_id, status, total, created_at)
SELECT n,
       1 + floor(random() * 100000)::integer,
       CASE WHEN r < 0.02 THEN 'pending' WHEN r < 0.10 THEN 'cancelled' ELSE 'paid' END,
       (10 + floor(random() * 5000))::integer * 1000,
       timestamptz '2024-01-01 00:00:00+07' + n * interval '30 seconds'
FROM (SELECT n, random() AS r FROM generate_series(1, 2000000) AS n) AS source;

-- Dọn bảng và cập nhật thống kê, để database ước lượng đúng
VACUUM ANALYZE big_orders;
