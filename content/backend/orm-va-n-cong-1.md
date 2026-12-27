---
title: "ORM và lỗi N+1"
seoTitle: "ORM là gì? Lỗi N+1 query và cách sửa"
description: "ORM viết SQL giúp bạn, nên cũng viết 21 câu ở chỗ chỉ cần 1. Cách nhìn thấy điều đó, ba cách sửa và khi nào nên tự viết SQL."
hint: "thấy được SQL mà ORM sinh ra"
group: "data"
order: 25
stage: 1
---

## Khái niệm

**ORM** là thư viện giúp code làm việc với database thông qua đối tượng, thay vì viết SQL. Tên đầy đủ là Object-Relational Mapping.

| Trong code | Trong database |
|---|---|
| Class | Bảng |
| Đối tượng | Dòng |
| Thuộc tính | Cột |

ORM tự viết câu SQL từ thao tác của bạn. Mỗi ngôn ngữ có ORM riêng: Hibernate (Java), Entity Framework (C#), Eloquent (Laravel), Prisma (TypeScript), SQLAlchemy (Python).

Hai cách ORM lấy dữ liệu liên quan:

- **Lazy loading:** khi nào dùng tới mới lấy.
- **Eager loading:** lấy luôn từ đầu.

**N+1** là lỗi hay gặp nhất khi dùng ORM: chạy 1 câu lấy danh sách, rồi thêm N câu nữa, mỗi dòng một câu.

## Vấn đề thực tế

Trang quản trị liệt kê 20 sự kiện, kèm số ghế của mỗi sự kiện. Code chỉ có một vòng lặp: lấy mọi sự kiện, rồi với từng sự kiện in ra số phần tử trong `event.seats`.

Trên máy bạn, nó chạy tức thì. Lên thật, trang chậm dần khi số sự kiện tăng. Đoạn code không có câu SQL nào nên cũng không có gì trông đáng ngờ. Nhưng database nhận được **21 câu truy vấn**:

```sql
SELECT id, name, starts_at FROM events;            -- 1 câu lấy 20 sự kiện
SELECT id, label, price, status FROM seats WHERE event_id = 1;
SELECT id, label, price, status FROM seats WHERE event_id = 2;
-- ... thêm 18 câu nữa
```

Đó là lỗi **N+1**: một câu lấy danh sách, rồi mỗi phần tử thêm một câu. Nếu mỗi lượt đi về database mất 2 ms thì 21 câu là 42 ms. Danh sách 1.000 dòng thì riêng thời gian chờ đã là 2 giây.

## Cách giải quyết

**ORM** (Object-Relational Mapping) cho bạn làm việc với bảng như làm việc với object. Bạn gọi hàm, nó viết SQL, chạy, rồi đổi các dòng thành object.

Phần tiện nhất cũng là phần dễ gây N+1. Với nhiều ORM như Hibernate, SQLAlchemy, Django ORM và Eloquent, `event.seats` trông như một trường bình thường, nhưng chạm vào nó là chạy một truy vấn. Cách này gọi là **lazy loading**, chưa cần thì chưa lấy. Prisma không làm vậy, ở đó N+1 đến từ việc tự gọi truy vấn trong vòng lặp.

Vì vậy có một quy tắc: **dùng ORM thì phải nhìn SQL nó sinh ra.** Bạn vẫn cần biết SQL, chỉ là đỡ phải gõ.

## Nhìn thấy SQL

- Khi phát triển, bật log SQL của ORM. Mở một trang rồi đếm. Thấy cùng một câu lặp lại, chỉ khác tham số, là N+1.
- Với trang quan trọng, viết test đếm số truy vấn, để sau này ai vô tình thêm lại N+1 thì test báo đỏ.
- Trên hệ thống thật, `pg_stat_statements` của PostgreSQL cho biết câu nào được gọi nhiều nhất. N+1 thường là câu rất nhanh nhưng có số lần gọi cao bất thường.

## Ba cách sửa

Với 20 sự kiện ở trên:

| Cách | Số câu | Hợp khi |
|---|---|---|
| Không làm gì | 21 | |
| `JOIN` lấy cả hai bảng | 1 | Mỗi sự kiện có ít ghế |
| Lấy theo lô bằng `IN` | 2 | Mỗi sự kiện có nhiều ghế |
| Truy vấn đúng thứ cần hiển thị | 1 | Chỉ để xem |

**`JOIN`.** Một câu lấy hết. Đổi lại, thông tin sự kiện lặp lại trên từng dòng ghế.

```sql
SELECT e.id, e.name, s.id, s.label
FROM events e LEFT JOIN seats s ON s.event_id = e.id;
```

**Lấy theo lô.** Câu đầu lấy sự kiện, câu sau lấy ghế của tất cả sự kiện đó. ORM ghép hai phần lại giúp bạn.

```sql
SELECT id, name FROM events;
SELECT id, event_id, label FROM seats WHERE event_id IN (1, 2, 3 /* ... 20 */);
```

**Truy vấn đúng thứ cần.** Trang này chỉ cần *số* ghế, vậy hãy để database đếm. Kéo 100 ghế về rồi đếm trong code là làm việc thừa, dù chỉ với một câu truy vấn.

```sql
SELECT e.id, e.name, count(s.id) AS seat_count
FROM events e LEFT JOIN seats s ON s.event_id = e.id
GROUP BY e.id, e.name;
```

Mỗi ORM có tên gọi riêng cho việc lấy kèm:

| ORM | Lấy kèm bằng |
|---|---|
| Hibernate (Java) | `join fetch` |
| Prisma (TypeScript) | `include` |
| SQLAlchemy (Python) | `joinedload`, `selectinload` |
| Django ORM (Python) | `select_related`, `prefetch_related` |
| Eloquent (PHP) | `with` |

## Những bẫy khác của ORM

- **Trả thẳng object của ORM ra API.** Có thể lộ cột như `password_hash`. Với một số ORM, việc tạo JSON còn chạm vào các quan hệ và kéo theo truy vấn ngầm. Luôn đổi sang cấu trúc riêng, xem [Thiết kế API](/system-design/thiet-ke-api#không-trả-thẳng-dòng-trong-database).
- **Sửa hàng loạt bằng vòng lặp.** Kéo 5.000 ghế lên để sửa từng cái là hơn 5.000 câu. `UPDATE seats SET ... WHERE event_id = 42` là một câu.
- **`JOIN` cùng phân trang.** Sau khi `JOIN`, 10 sự kiện thành 50 dòng, nên `LIMIT 10` đặt nhầm chỗ sẽ cắt sai. Phải phân trang bảng sự kiện trước rồi mới lấy ghế. Hãy xem SQL để biết ORM của bạn làm thế nào.
- **Đọc rồi ghi không khóa.** ORM không tự chống việc hai người cùng sửa một dòng. Xem [Transaction và lock](/system-design/transaction-va-lock).

## Nên dùng ORM hay viết SQL

| | ORM | Tự viết SQL |
|---|---|---|
| Thêm, sửa, xóa, lấy theo id | Ngắn, ít sai | Lặp lại nhiều |
| Báo cáo, thống kê | Khó đọc, khó tối ưu | Rõ ràng |
| Biết chắc câu nào sẽ chạy | Phải xem log | Thấy ngay |
| Tính năng riêng của PostgreSQL | Hỗ trợ một phần | Dùng được hết |

Giữa hai cách còn có query builder, viết SQL bằng hàm của ngôn ngữ và được kiểm tra kiểu. Nhiều dự án dùng ORM cho phần ghi và SQL cho phần đọc phức tạp. Hai cách sống chung được.

## Khi nào chưa cần

- Bạn chưa quen SQL. Hãy học SQL trước, vì lúc có lỗi bạn sẽ phải đọc nó.
- Ứng dụng chỉ có vài truy vấn. Gọi thẳng SQL có tham số là đủ.

Dù chọn cách nào, đừng bao giờ nối chuỗi từ người dùng vào câu SQL. Truyền chúng làm tham số để tránh [SQL injection](/system-design/bao-mat).

## Tự kiểm tra

<details>
<summary>1. Trang có 50 đơn, mỗi đơn hiện tên sự kiện và tên khách, cả hai đều lấy khi cần. Nhiều nhất bao nhiêu câu truy vấn?</summary>

101: một câu lấy đơn, 50 câu lấy sự kiện, 50 câu lấy khách. Con số thật có thể ít hơn, vì một số ORM nhớ lại object đã lấy trong cùng một phiên.
</details>

<details>
<summary>2. Vì sao N+1 hiếm khi bị phát hiện trên máy của người viết code?</summary>

Database nằm ngay trên máy nên mỗi lượt đi về gần như không mất thời gian, và dữ liệu thử thường chỉ có vài dòng. Lên thật, cả độ trễ lẫn số dòng đều tăng.
</details>

<details>
<summary>3. Có nên cấu hình để ORM luôn lấy kèm mọi quan hệ không?</summary>

Không. Khi đó mọi nơi lấy sự kiện đều kéo theo ghế, kể cả nơi không cần. Hãy chọn thứ cần lấy ở từng truy vấn.
</details>
