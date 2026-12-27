---
title: "JSONB"
seoTitle: "JSONB trong PostgreSQL: truy vấn, cập nhật và index GIN"
description: "Lưu thuộc tính linh hoạt trong cột JSONB, đọc bằng ->, ->>, @>, ?, sửa bằng jsonb_set, và khi nào nên dùng cột thường."
hint: "->, ->>, @>, jsonb_set, GIN"
group: "query"
order: 20
stage: 2
---

## Khái niệm

**JSONB** là kiểu dữ liệu của PostgreSQL để lưu một giá trị JSON trong một ô của bảng.

**JSON** là cách viết dữ liệu thành các cặp khóa và giá trị, ví dụ `{"color": "Đen", "ram": 8}`. Ở đây `color` và `ram` là khóa.

Kiểu này hợp với thông tin mà mỗi dòng một khác. Điện thoại có số SIM, laptop có cỡ màn hình, tai nghe có bluetooth. Tạo cho mỗi thứ một cột thì phần lớn các ô sẽ trống.

### json và jsonb

PostgreSQL có hai kiểu tên gần giống nhau:

```sql
SELECT '{"ram": 8,   "color": "Đen", "ram": 12}'::json AS json;
SELECT '{"ram": 8,   "color": "Đen", "ram": 12}'::jsonb AS jsonb;
```

```text
                  json
-----------------------------------------
 {"ram": 8,   "color": "Đen", "ram": 12}
(1 row)

            jsonb
-----------------------------
 {"ram": 12, "color": "Đen"}
(1 row)
```

| | `json` | `jsonb` |
|---|---|---|
| Lưu | Nguyên văn chữ đã gõ | Dạng nhị phân đã phân tích |
| Khóa trùng | Giữ cả hai | Giữ giá trị cuối |
| Thứ tự khóa | Giữ nguyên | Có thể đổi |
| Đọc một khóa | Phân tích lại mỗi lần | Nhanh hơn |
| Index GIN | Không | Có |

Hầu như luôn chọn `jsonb`. Chữ `b` là viết tắt của binary, tức nhị phân.

MySQL cũng có kiểu `JSON`, nhưng không có toán tử `@>`, `?` và index GIN nói trong bài này.

## Thêm cột thuộc tính cho sản phẩm

```sql
ALTER TABLE products ADD COLUMN attributes jsonb NOT NULL DEFAULT '{}';

UPDATE products SET attributes = '{"color": "Đen", "ram": 8, "sim": 2}' WHERE id = 1;
UPDATE products SET attributes = '{"color": "Trắng", "ram": 12, "sim": 2}' WHERE id = 2;
UPDATE products SET attributes = '{"ram": 16, "screen": {"size": 14, "touch": false}}' WHERE id = 5;
UPDATE products SET attributes = '{"ram": 32, "screen": {"size": 16, "touch": true}}' WHERE id = 6;
UPDATE products SET attributes = '{"color": "Đen", "bluetooth": true}' WHERE id = 8;
```

`'{}'` là JSON rỗng. Sản phẩm chưa có thuộc tính nào sẽ mang giá trị này thay vì `NULL`.

## Đọc giá trị: -> và ->>

```sql
SELECT id, attributes -> 'color' AS mot_mui_ten, attributes ->> 'color' AS hai_mui_ten
FROM products
WHERE id IN (1, 2, 5)
ORDER BY id;
```

```text
 id | mot_mui_ten | hai_mui_ten
----+-------------+-------------
  1 | "Đen"       | Đen
  2 | "Trắng"     | Trắng
  5 | NULL        | NULL
(3 rows)
```

- `->` trả về `jsonb`, nên chữ còn dấu nháy kép.
- `->>` trả về `text`, tức chữ bình thường.
- Khóa không tồn tại thì ra `NULL`, không báo lỗi. Gõ sai tên khóa cũng chỉ ra `NULL`.

Muốn vào sâu hơn thì nối các mũi tên. Kết quả của `->>` là chữ, nên phải đổi kiểu trước khi so sánh như số:

```sql
SELECT name, attributes -> 'screen' ->> 'size' AS man_hinh
FROM products
WHERE (attributes ->> 'ram')::integer >= 16
ORDER BY id;
```

```text
      name      | man_hinh
----------------+----------
 Laptop Gió     | 14
 Laptop Gió Pro | 16
(2 rows)
```

## Tìm kiếm: @> và ?

`@>` nghĩa là **chứa**: cột bên trái có chứa JSON bên phải không.

```sql
SELECT id, name FROM products
WHERE attributes @> '{"color": "Đen"}'
ORDER BY id;
```

```text
 id |      name
----+----------------
  1 | Điện thoại Sao
  8 | Tai nghe
(2 rows)
```

`?` nghĩa là **có khóa này không**, bất kể giá trị. Nó chỉ xem các khóa ở lớp ngoài cùng:

```sql
SELECT id, name FROM products
WHERE attributes ? 'screen'
ORDER BY id;
```

```text
 id |      name
----+----------------
  5 | Laptop Gió
  6 | Laptop Gió Pro
(2 rows)
```

## Cập nhật

`jsonb_set` nhận ba thứ: giá trị JSON, đường dẫn tới khóa, và giá trị mới. Nó trả về một JSON mới, nên phải gán lại vào cột.

```sql
UPDATE products
SET attributes = jsonb_set(attributes, '{screen,size}', '15')
WHERE id = 5
RETURNING attributes;
```

```text
                     attributes
-----------------------------------------------------
 {"ram": 16, "screen": {"size": 15, "touch": false}}
(1 row)

UPDATE 1
```

`{screen,size}` nghĩa là vào khóa `screen`, rồi tới khóa `size`. Các khóa khác giữ nguyên.

Hai toán tử khác cũng hay dùng: `||` để thêm hoặc ghi đè khóa, `-` để xóa khóa.

```sql
UPDATE products
SET attributes = (attributes || '{"ram": 16, "nfc": true}') - 'sim'
WHERE id = 2
RETURNING attributes;
```

```text
                 attributes
--------------------------------------------
 {"nfc": true, "ram": 16, "color": "Trắng"}
(1 row)

UPDATE 1
```

Dù chỉ sửa một khóa, PostgreSQL vẫn ghi lại cả dòng, gồm toàn bộ JSON.

## Index GIN

Không có [index](/co-so-du-lieu/index-b-tree), database phải mở JSON của từng dòng để tìm. **GIN** là loại index cho giá trị có nhiều phần bên trong. Nó ghi lại mỗi khóa và mỗi giá trị đang có ở những dòng nào.

Mười hai sản phẩm thì quá ít để thấy tác dụng. Ta tạo một bảng thử có 100.000 dòng, trong đó có 1.000 mã `model` khác nhau:

```sql
CREATE TABLE many_products AS
SELECT n AS id, jsonb_build_object('model', n % 1000, 'ram', 8) AS attributes
FROM generate_series(1, 100000) AS n;

CREATE INDEX many_products_attributes ON many_products USING gin (attributes);
ANALYZE many_products;
```

`EXPLAIN` cho xem cách database chạy một câu lệnh. Bài [Đọc EXPLAIN](/co-so-du-lieu/doc-explain) nói kỹ hơn.

```sql
EXPLAIN (COSTS OFF)
SELECT id FROM many_products WHERE attributes @> '{"model": 7}';
```

```text
                        QUERY PLAN
-----------------------------------------------------------
 Bitmap Heap Scan on many_products
   Recheck Cond: (attributes @> '{"model": 7}'::jsonb)
   ->  Bitmap Index Scan on many_products_attributes
         Index Cond: (attributes @> '{"model": 7}'::jsonb)
(4 rows)
```

Tên index hiện ra, nghĩa là nó được dùng. Nhưng cùng điều kiện đó viết bằng `->>` thì không:

```sql
EXPLAIN (COSTS OFF)
SELECT id FROM many_products WHERE attributes ->> 'model' = '7';
```

```text
                       QUERY PLAN
--------------------------------------------------------
 Seq Scan on many_products
   Filter: ((attributes ->> 'model'::text) = '7'::text)
(2 rows)
```

`Seq Scan` là đọc hết cả bảng. Index GIN trên cột giúp được `@>` và `?`, không giúp phép so sánh với `->>`.

## Khi nào dùng cột thường

| Thông tin | Nên dùng |
|---|---|
| Dòng nào cũng có | Cột thường |
| Cần ràng buộc, khóa ngoại | Cột thường |
| Hay lọc, sắp xếp, cộng | Cột thường |
| Mỗi dòng một khác, ít khi lọc | JSONB |
| Nhận từ hệ thống khác, cần giữ nguyên các trường | JSONB |

Database không tự kiểm tra bên trong JSONB. Một dòng ghi `"ram": 8`, dòng khác ghi `"RAM": "8 GB"`, cả hai đều được nhận. Còn cột `ram integer` sẽ chặn ngay giá trị sai kiểu.

Vì vậy, giá và tồn kho phải là cột thường. Nếu một khóa trong JSONB được dùng ở khắp nơi, hãy chuyển nó thành cột.

## Ghi nhớ

- Chọn `jsonb`, không chọn `json`.
- `->` ra JSON, `->>` ra chữ. `@>` hỏi có chứa không, `?` hỏi có khóa không.
- Index GIN giúp `@>` và `?`, không giúp `->>`.
- Thông tin dòng nào cũng có thì để ở cột thường.

## Tự kiểm tra

<details>
<summary>1. Vì sao `WHERE attributes -> 'ram' > 8` báo lỗi?</summary>

Vì `->` trả về `jsonb`, không so sánh trực tiếp với số nguyên được. Viết `(attributes ->> 'ram')::integer > 8`.
</details>

<details>
<summary>2. Sản phẩm nào cũng có cân nặng để tính phí giao hàng. Lưu ở đâu?</summary>

Ở cột thường, kiểu số, có `NOT NULL`. Dòng nào cũng có, lại dùng để tính toán, nên cần database kiểm tra giúp.
</details>

<details>
<summary>3. Đã có index GIN mà câu `WHERE attributes ->> 'color' = 'Đen'` vẫn chậm. Sửa thế nào?</summary>

Viết lại thành `WHERE attributes @> '{"color": "Đen"}'`. Index GIN trên cột không dùng được cho phép so sánh với `->>`.
</details>
