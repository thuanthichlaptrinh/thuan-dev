---
title: "Redis: key-value"
seoTitle: "Redis là gì? Database key-value, lệnh cơ bản và TTL"
description: "Redis lưu từng cặp khóa và giá trị trong RAM. Bài này giới thiệu vài lệnh cơ bản, TTL, việc nên dùng và việc không nên dùng."
hint: "khóa, giá trị, TTL"
group: "nosql"
order: 36
stage: 6
---

## Khái niệm

**Redis** là database kiểu **key-value**: mỗi dữ liệu là một cặp gồm khóa và giá trị, và muốn lấy giá trị thì phải đưa đúng khóa.

- **Key** (khóa) là một cái tên không trùng, ví dụ `cart:1`.
- **Value** (giá trị) là dữ liệu nằm dưới tên đó.

Redis giữ dữ liệu trong **RAM**, tức bộ nhớ tạm của máy, nên đọc và ghi rất nhanh. PostgreSQL giữ dữ liệu gốc trên ổ đĩa.

## So với một bảng

Có thể hình dung Redis như một bảng chỉ có hai cột, và chỉ tìm được theo cột đầu:

| key | value |
|---|---|
| `otp:2` | `481920` |
| `views:product:8` | `2` |
| `cart:1` | sản phẩm 8: 3 cái, sản phẩm 10: 1 cái |

Redis không có JOIN và không có khóa ngoại. Câu "tìm các giỏ hàng có tai nghe" là một dòng `WHERE` trong SQL. Với các lệnh cơ bản của Redis, bạn phải đọc từng giỏ, hoặc tự lưu thêm một danh sách riêng cho câu hỏi này. Redis 8 có sẵn phần tìm kiếm, nhưng phải khai báo index trước và là phần nâng cao.

Tên khóa do bạn tự đặt. Cách quen dùng là `loại:mã`, để nhìn tên là biết bên trong có gì.

## Ghi và đọc

`SET` ghi một giá trị, `GET` đọc ra, `DEL` xóa. Các lệnh trong bài gõ trong `redis-cli`, chương trình dòng lệnh đi kèm Redis.

```bash
SET product:8:price 500000
GET product:8:price
DEL product:8:price
GET product:8:price
```

```text
OK
"500000"
(integer) 1
(nil)
```

`(integer) 1` là số khóa đã xóa. `(nil)` nghĩa là khóa không tồn tại.

## Đếm

`INCR` cộng thêm 1 vào một con số. Khóa chưa có thì Redis coi như đang là 0.

```bash
INCR views:product:8
INCR views:product:8
```

```text
(integer) 1
(integer) 2
```

Redis chạy từng lệnh một, xong lệnh này mới tới lệnh khác. Hai người xem cùng lúc thì vẫn được cộng đủ hai.

## Nhiều mục trong một khóa

Giá trị không chỉ là một chuỗi. **Hash** là kiểu chứa nhiều cặp tên và giá trị nhỏ trong cùng một khóa. Ở đây, giỏ hàng của khách 1 dùng mã sản phẩm làm tên và số lượng làm giá trị:

```bash
HSET cart:1 8 2 10 1
HINCRBY cart:1 8 1
HGETALL cart:1
```

```text
(integer) 2
(integer) 3
1) "8"
2) "3"
3) "10"
4) "1"
```

- `HSET` thêm hai mục: 2 cái sản phẩm 8 và 1 cái sản phẩm 10.
- `HINCRBY` tăng sản phẩm 8 thêm 1, thành 3.
- `HGETALL` đọc cả giỏ, in lần lượt tên rồi giá trị.

Redis còn có list, set và sorted set. Xem ở bài [Redis cần biết](/backend/redis-can-biet).

## TTL: tự xóa khi hết giờ

**TTL** (time to live) là số giây còn lại trước khi khóa tự bị xóa. Mã xác nhận gửi qua tin nhắn chỉ dùng được 5 phút, tức 300 giây:

```bash
SET otp:2 481920 EX 300
TTL otp:2
```

```text
OK
(integer) 300
```

Sau 300 giây, `GET otp:2` trả về `(nil)`. Bạn không phải viết việc dọn dẹp. Trong PostgreSQL, bạn phải tự lưu giờ hết hạn, tự kiểm tra và tự xóa dòng cũ.

Khóa không đặt hạn thì nằm lại mãi, `TTL` của nó là `-1`.

## Dùng làm gì

| Việc | Vì sao hợp |
|---|---|
| **Cache**: giữ bản sao của kết quả hay đọc | Nhanh, hết hạn thì lấy lại từ database chính |
| Phiên đăng nhập, mã xác nhận | Lấy theo khóa, tự hết hạn |
| Đếm lượt xem, giới hạn số lần gọi | `INCR` nhanh và không đếm sót |
| Giỏ hàng tạm | Đọc ghi liên tục, mất thì khách chọn lại |

## Không dùng làm gì

- **Bản gốc duy nhất của đơn hàng, tiền, tài khoản.** Với cấu hình mặc định, Redis chỉ chép dữ liệu ra ổ đĩa theo từng đợt. Máy tắt đột ngột thì mất những gì ghi sau đợt cuối.
- **Tìm theo nhiều điều kiện, làm báo cáo.** Đây là việc của SQL.
- **Dữ liệu lớn hơn RAM.** RAM đắt hơn ổ đĩa nhiều.

Vì vậy Redis thường đứng cạnh PostgreSQL, ít khi thay cho PostgreSQL. Dữ liệu gốc ở PostgreSQL, bản sao cần đọc nhanh ở Redis.

## Ghi nhớ

- Redis lấy giá trị theo khóa. Hãy đặt tên khóa sao cho lúc cần đọc là biết ngay.
- TTL giúp dữ liệu tạm tự biến mất.
- Dữ liệu không được phép mất thì bản gốc phải nằm ở nơi khác.

## Tự kiểm tra

<details>
<summary>1. Vì sao mã xác nhận hợp để lưu ở Redis?</summary>

Mã chỉ cần sống vài phút và luôn được lấy theo khóa. TTL lo việc hết hạn, và lỡ mất thì gửi lại mã khác.
</details>

<details>
<summary>2. Lệnh TTL trả về -1 nghĩa là gì?</summary>

Khóa đang tồn tại nhưng không có hạn, nên sẽ không tự bị xóa. Nếu đó là dữ liệu tạm thì bạn đã quên đặt hạn.
</details>

<details>
<summary>3. Muốn biết doanh thu từng danh mục theo tháng thì hỏi Redis hay PostgreSQL?</summary>

PostgreSQL. Câu này cần nối bảng, gom nhóm và tính tổng, còn Redis hợp với việc lấy theo khóa.
</details>
