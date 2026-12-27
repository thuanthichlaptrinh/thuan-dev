---
title: "Kiểu dữ liệu và NULL"
seoTitle: "Kiểu dữ liệu trong PostgreSQL và cách làm việc với NULL"
description: "Các kiểu dữ liệu hay dùng cho số, tiền, chữ, ngày giờ. NULL nghĩa là gì, vì sao so sánh với NULL không ra đúng hay sai."
hint: "số, chữ, ngày giờ, giá trị trống"
group: "query"
order: 5
stage: 0
---

## Khái niệm

**Kiểu dữ liệu** là loại giá trị mà một cột được phép chứa, ví dụ số nguyên, chữ, ngày.

Chọn kiểu đúng thì cơ sở dữ liệu tự chặn giá trị vô lý, sắp xếp đúng, và tính toán được. Lưu ngày bằng kiểu chữ thì `31/02/2026` vẫn vào được, còn kiểu `date` thì không.

## Các kiểu hay dùng

| Lưu gì | Kiểu nên dùng |
|---|---|
| Số nguyên | `integer`, hoặc `bigint` khi có thể vượt 2,1 tỉ |
| Tiền, số cần chính xác | `numeric(12, 2)`, hoặc số nguyên nếu tiền không có phần lẻ |
| Chữ | `text` |
| Đúng, sai | `boolean` |
| Ngày | `date` |
| Thời điểm | `timestamptz` |
| Mã ngẫu nhiên | `uuid` |

Ba điều hay nhầm:

**Đừng lưu tiền bằng số thực.** Kiểu `real` và `double precision` chỉ lưu gần đúng:

```sql
SELECT 0.1::double precision + 0.2::double precision AS so_thuc, 0.1::numeric + 0.2::numeric AS chinh_xac;
```

```text
       so_thuc       | chinh_xac
---------------------+-----------
 0.30000000000000004 |       0.3
(1 row)
```

Dấu `::` đổi giá trị sang kiểu khác. Đây là cách viết riêng của PostgreSQL, SQL chuẩn viết là `CAST(0.1 AS numeric)`.

**Dùng `timestamptz` cho thời điểm.** PostgreSQL đổi thời điểm về giờ UTC khi lưu, rồi đổi sang múi giờ của người xem khi đọc. Kiểu `timestamp` không có `tz` bỏ qua múi giờ, hai máy ở hai nơi sẽ hiểu khác nhau.

**Chia hai số nguyên ra số nguyên.** Phần lẻ bị bỏ đi:

```sql
SELECT 7 / 2 AS so_nguyen, 7 / 2.0 AS co_phan_le;
```

```text
 so_nguyen |     co_phan_le
-----------+--------------------
         3 | 3.5000000000000000
(1 row)
```

## Làm việc với ngày

```sql
SELECT id, ordered_on, ordered_on + 7 AS han_giao, EXTRACT(MONTH FROM ordered_on) AS thang
FROM orders
WHERE ordered_on >= '2026-03-01' AND ordered_on < '2026-04-01'
ORDER BY id;
```

```text
 id | ordered_on |  han_giao  | thang
----+------------+------------+-------
  6 | 2026-03-03 | 2026-03-10 |     3
  7 | 2026-03-15 | 2026-03-22 |     3
  8 | 2026-03-28 | 2026-04-04 |     3
(3 rows)
```

Cộng số với `date` là cộng số ngày. Lọc theo tháng nên viết dạng "từ đầu tháng này tới trước đầu tháng sau", để khỏi phải nhớ tháng có bao nhiêu ngày.

## NULL là gì

**NULL** nghĩa là **không có giá trị**, hoặc chưa biết. NULL không phải số 0, cũng không phải chuỗi rỗng `''`.

Trong cửa hàng mẫu, khách Chi và Hà chưa cho email, nên cột `email` là NULL.

## So sánh với NULL

So sánh bất cứ thứ gì với NULL đều ra NULL, tức là "không biết":

```sql
SELECT 1 = 1 AS bang, 1 = 2 AS khac, 1 = NULL AS voi_null, NULL = NULL AS hai_null;
```

```text
 bang | khac | voi_null | hai_null
------+------+----------+----------
 t    | f    | NULL     | NULL
(1 row)
```

`t` là đúng, `f` là sai. Hai thứ chưa biết thì cũng không biết chúng có bằng nhau không.

`WHERE` chỉ giữ dòng có điều kiện **đúng**. Vì vậy câu này không ra dòng nào:

```sql
SELECT name FROM customers WHERE email = NULL;
```

```text
 name
------
(0 rows)
```

Phải dùng `IS NULL`, hoặc `IS NOT NULL` cho chiều ngược lại:

```sql
SELECT name FROM customers WHERE email IS NULL ORDER BY id;
```

```text
 name
------
 Chi
 Hà
(2 rows)
```

### Dòng biến mất vì NULL

Lấy các khách có email khác `an@example.com`:

```sql
SELECT name FROM customers WHERE email <> 'an@example.com' ORDER BY id;
```

```text
 name
-------
 Bình
 Dũng
 Giang
(3 rows)
```

Chi và Hà không có trong kết quả, dù rõ ràng email của họ không phải địa chỉ đó. Với họ, điều kiện ra NULL nên dòng bị bỏ. Muốn giữ lại thì dùng `IS DISTINCT FROM`, phép so sánh coi NULL như một giá trị bình thường:

```sql
SELECT name FROM customers WHERE email IS DISTINCT FROM 'an@example.com' ORDER BY id;
```

```text
 name
-------
 Bình
 Chi
 Dũng
 Giang
 Hà
(5 rows)
```

## COALESCE: thay NULL bằng giá trị khác

`COALESCE` trả về giá trị đầu tiên không phải NULL:

```sql
SELECT name, COALESCE(email, 'chưa có') AS lien_he FROM customers WHERE city = 'Hà Nội' ORDER BY id;
```

```text
 name |    lien_he
------+----------------
 An   | an@example.com
 Chi  | chưa có
 Hà   | chưa có
(3 rows)
```

Phép tính có NULL cũng ra NULL: `100 + NULL` là NULL. Cột nào bắt buộc phải có giá trị thì đặt `NOT NULL` ngay khi tạo bảng.

## Ghi nhớ

- Tiền dùng `numeric` hoặc số nguyên. Thời điểm dùng `timestamptz`.
- NULL là chưa biết. So sánh với NULL phải dùng `IS NULL`.
- Điều kiện `<>` làm mất các dòng NULL mà không báo lỗi.

## Tự kiểm tra

<details>
<summary>1. Vì sao không lưu giá tiền bằng `real`?</summary>

Vì `real` chỉ lưu gần đúng. Cộng nhiều lần thì sai số lộ ra, tổng tiền không khớp.
</details>

<details>
<summary>2. Cột `discount` có dòng là NULL. `price - discount` ở dòng đó ra gì, và sửa thế nào?</summary>

Ra NULL. Viết `price - COALESCE(discount, 0)` để coi "không có giảm giá" là 0.
</details>

<details>
<summary>3. Số 0 và NULL ở cột tồn kho khác nhau thế nào?</summary>

Số 0 là biết chắc đã hết hàng. NULL là chưa biết còn bao nhiêu. Trong cửa hàng mẫu, cột `stock` có `NOT NULL` nên không có trường hợp thứ hai.
</details>
