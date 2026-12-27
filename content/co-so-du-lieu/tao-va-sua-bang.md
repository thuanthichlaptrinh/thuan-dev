---
title: "Tạo và sửa bảng"
seoTitle: "CREATE TABLE, ALTER TABLE, DROP TABLE trong PostgreSQL"
description: "Tạo bảng với CREATE TABLE, đặt khóa và ràng buộc, tự sinh mã, rồi thay đổi cấu trúc bảng bằng ALTER TABLE."
hint: "CREATE TABLE, ALTER TABLE"
group: "query"
order: 9
stage: 0
---

## Khái niệm

Các lệnh SQL chia thành hai nhóm chính:

- **DDL** (Data Definition Language) thay đổi **cấu trúc**: tạo, sửa, xóa bảng.
- **DML** (Data Manipulation Language) làm việc với **dữ liệu** bên trong: thêm, sửa, xóa dòng.

Bài này nói về DDL. Ba lệnh chính là `CREATE`, `ALTER` và `DROP`.

## CREATE TABLE: tạo bảng

Mỗi dòng trong ngoặc là một cột: tên, kiểu dữ liệu, rồi tới ràng buộc.

```sql
CREATE TABLE suppliers (
  id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      text NOT NULL,
  email     text UNIQUE,
  rating    integer CHECK (rating BETWEEN 1 AND 5),
  is_active boolean NOT NULL DEFAULT true
);
```

```text
CREATE TABLE
```

| Phần | Nghĩa là |
|---|---|
| `GENERATED ALWAYS AS IDENTITY` | Database tự sinh số tăng dần cho `id` |
| `PRIMARY KEY` | Khóa chính |
| `NOT NULL` | Bắt buộc có giá trị |
| `UNIQUE` | Không trùng. Nhiều dòng NULL thì vẫn được |
| `CHECK (...)` | Phải thỏa điều kiện |
| `DEFAULT ...` | Giá trị dùng khi không ghi gì |

Bạn sẽ gặp cách viết cũ là `id serial PRIMARY KEY`. Cách đó vẫn chạy, còn `IDENTITY` là cách theo chuẩn SQL. MySQL viết là `AUTO_INCREMENT`.

## Thử các ràng buộc

```sql
INSERT INTO suppliers (name, rating) VALUES ('Nhà cung cấp A', 5);
INSERT INTO suppliers (name, rating) VALUES ('Nhà cung cấp B', 9);
```

```text
INSERT 0 1
ERROR:  new row for relation "suppliers" violates check constraint "suppliers_rating_check"
DETAIL:  Failing row contains (2, Nhà cung cấp B, null, 9, t).
```

Dòng đầu vào được. Dòng sau bị từ chối vì điểm phải từ 1 tới 5. Thông báo lỗi ghi rõ tên ràng buộc bị vi phạm.

## Khóa ngoại

Từ khóa `REFERENCES` tạo khóa ngoại. Bảng dưới ghi nhà cung cấp nào bán sản phẩm nào:

```sql
CREATE TABLE product_suppliers (
  product_id  integer NOT NULL REFERENCES products (id),
  supplier_id integer NOT NULL REFERENCES suppliers (id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, supplier_id)
);
```

```text
CREATE TABLE
```

Khóa chính ở đây gồm hai cột, nên mỗi cặp sản phẩm và nhà cung cấp chỉ xuất hiện một lần.

`ON DELETE` cho biết phải làm gì khi dòng được trỏ tới bị xóa:

| Lựa chọn | Khi xóa dòng cha |
|---|---|
| Không ghi gì | Từ chối nếu còn dòng con |
| `ON DELETE CASCADE` | Xóa luôn các dòng con |
| `ON DELETE SET NULL` | Đặt khóa ngoại của dòng con thành NULL |

Cẩn thận với `CASCADE`: xóa một dòng có thể kéo theo rất nhiều dòng khác. Dùng cho dữ liệu chỉ có nghĩa khi đi cùng dòng cha, đừng dùng cho đơn hàng hay hóa đơn.

## ALTER TABLE: sửa bảng

```sql
ALTER TABLE suppliers ADD COLUMN phone text;
ALTER TABLE suppliers RENAME COLUMN name TO company_name;
ALTER TABLE suppliers ALTER COLUMN rating SET DEFAULT 3;
ALTER TABLE suppliers ADD CONSTRAINT phone_not_empty CHECK (phone <> '');
ALTER TABLE suppliers DROP COLUMN email;
```

```text
ALTER TABLE
ALTER TABLE
ALTER TABLE
ALTER TABLE
ALTER TABLE
```

Xem lại kết quả trong `psql`:

```sql
\d suppliers
```

```text
                           Table "public.suppliers"
    Column    |  Type   | Collation | Nullable |           Default
--------------+---------+-----------+----------+------------------------------
 id           | integer |           | not null | generated always as identity
 company_name | text    |           | not null |
 rating       | integer |           |          | 3
 is_active    | boolean |           | not null | true
 phone        | text    |           |          |
Indexes:
    "suppliers_pkey" PRIMARY KEY, btree (id)
Check constraints:
    "phone_not_empty" CHECK (phone <> ''::text)
    "suppliers_rating_check" CHECK (rating >= 1 AND rating <= 5)
Referenced by:
    TABLE "product_suppliers" CONSTRAINT "product_suppliers_supplier_id_fkey" FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
```

Thêm cột `NOT NULL` vào bảng đã có dữ liệu thì phải kèm `DEFAULT`, vì các dòng cũ cần một giá trị:

```sql
ALTER TABLE products ADD COLUMN brand text NOT NULL;
```

```text
ERROR:  column "brand" of relation "products" contains null values
```

## DROP và TRUNCATE

| Lệnh | Làm gì |
|---|---|
| `DELETE FROM t` | Xóa các dòng, có thể lọc bằng `WHERE` |
| `TRUNCATE t` | Xóa sạch mọi dòng, rất nhanh |
| `DROP TABLE t` | Xóa cả bảng lẫn dữ liệu |

```sql
DROP TABLE product_suppliers;
DROP TABLE suppliers;
```

```text
DROP TABLE
DROP TABLE
```

Ba lệnh này không hỏi lại. Trên hệ thống thật, hãy chắc chắn đã có [bản sao lưu](/co-so-du-lieu/sao-luu).

## Trong dự án thật

Đừng gõ `ALTER TABLE` thẳng vào database của dự án. Mỗi thay đổi nên nằm trong một file, lưu cùng code, để mọi máy có cùng cấu trúc. Cách làm này gọi là [migration](/backend/migration).

## Ghi nhớ

- `CREATE TABLE` khai báo cột, kiểu và ràng buộc.
- Khóa ngoại tạo bằng `REFERENCES`. Nghĩ kỹ trước khi dùng `ON DELETE CASCADE`.
- Thêm cột `NOT NULL` vào bảng có dữ liệu thì cần `DEFAULT`.

## Tự kiểm tra

<details>
<summary>1. Cột email có `UNIQUE`. Hai khách cùng không có email thì có bị từ chối không?</summary>

Không. NULL là "chưa biết", nên hai NULL không bị coi là trùng nhau. Muốn bắt buộc có thì thêm `NOT NULL`.
</details>

<details>
<summary>2. Vì sao đặt ràng buộc trong bảng, khi ứng dụng đã kiểm tra rồi?</summary>

Vì dữ liệu còn đi vào từ nơi khác: ứng dụng thứ hai, một lệnh sửa tay, một đoạn code quên kiểm tra. Ràng buộc trong bảng áp dụng cho tất cả.
</details>

<details>
<summary>3. `TRUNCATE` và `DELETE` không có `WHERE` khác nhau thế nào?</summary>

Kết quả giống nhau, đều hết dòng. `TRUNCATE` nhanh hơn nhiều với bảng lớn vì không đi qua từng dòng, nhưng không lọc được, và bị từ chối nếu bảng khác đang có khóa ngoại trỏ tới.
</details>
