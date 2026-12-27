---
title: "Cassandra: wide-column"
seoTitle: "Cassandra là gì? Partition key, clustering key và consistency level"
description: "Cassandra chia dữ liệu ra nhiều máy theo partition key và ghi rất nhiều được. Bài này giải thích cách thiết kế bảng theo câu truy vấn."
hint: "partition key, clustering key"
group: "nosql"
order: 38
stage: 6
---

## Khái niệm

**Cassandra** là database kiểu **wide-column**: các dòng được gom thành từng nhóm theo một khóa, và các nhóm được chia ra nhiều máy.

Vài từ cần biết trước:

- **Node** là một máy chạy Cassandra. **Cluster** là cả cụm máy cùng làm việc.
- **Partition** (phân vùng) là một nhóm dòng luôn nằm cùng nhau trên một máy.
- **Replica** là bản sao. Mỗi partition thường được giữ ở vài máy, để hỏng một máy vẫn còn dữ liệu.

Trong Cassandra, mọi máy có vai trò như nhau. Gửi lệnh tới máy nào cũng được, máy đó tự chuyển tới đúng nơi giữ dữ liệu.

```flow
app: Ứng dụng (client) @ 0,1
n1: Node 1 (database) @ 1.5,0 | đơn của khách 2
n2*: Node 2 (database) @ 1.5,1 | đơn của khách 1
n3: Node 3 (database) @ 1.5,2 | đơn của khách 3
app -> n2: khách 1
caption: Mã khách quyết định đơn nằm ở máy nào. Đọc đơn của một khách chỉ cần hỏi đúng nơi giữ phần đó. Hình bỏ qua các bản sao.
```

## Hai phần của khóa chính

Cassandra dùng ngôn ngữ **CQL**, trông giống SQL. Khác biệt lớn nhất nằm ở khóa chính:

- **Partition key** quyết định dòng nằm ở partition nào, tức là máy nào.
- **Clustering key** quyết định thứ tự các dòng bên trong partition.

```cql
CREATE TABLE orders_by_customer (
  customer_id int,
  ordered_on  date,
  order_id    int,
  status      text,
  total       int,
  PRIMARY KEY ((customer_id), ordered_on, order_id)
) WITH CLUSTERING ORDER BY (ordered_on DESC, order_id DESC);
```

Phần trong ngoặc trong, `customer_id`, là partition key. Hai cột sau là clustering key. Vậy mọi đơn của một khách nằm cạnh nhau, đơn mới nhất đứng đầu.

## Đọc theo partition

Ghi dữ liệu dùng `INSERT` giống SQL. Giả sử bảng đã có ba đơn của khách 1 và một đơn của khách 2.

```cql
SELECT ordered_on, order_id, total
FROM orders_by_customer
WHERE customer_id = 1 AND ordered_on >= '2026-02-01';
```

```text
 ordered_on | order_id | total
------------+----------+----------
 2026-03-28 |        8 | 25900000
 2026-02-02 |        3 |  9000000

(2 rows)
```

Câu này nhanh vì chỉ đọc một đoạn liền nhau trong một partition. Không có `ORDER BY` mà kết quả vẫn đúng thứ tự, vì dữ liệu đã xếp sẵn.

Tìm theo cột ngoài khóa, chưa có index, thì bị từ chối:

```cql
SELECT order_id FROM orders_by_customer WHERE status = 'paid';
```

```text
InvalidRequest: Error from server: code=2200 [Invalid query]
message="Cannot execute this query as it might involve data filtering
and thus may have unpredictable performance. If you want to execute
this query despite the performance unpredictability, use ALLOW FILTERING"
```

Không có partition key, Cassandra phải lục trên mọi máy. `ALLOW FILTERING` là cách bảo nó cứ lục. Đừng dùng cho bảng lớn. Cassandra có index cho cột ngoài khóa, nhưng cách chính vẫn là thêm bảng, như phần dưới đây.

## Thiết kế bảng theo truy vấn

Với PostgreSQL, bạn tách bảng theo dữ liệu rồi viết câu nào cũng được. Với Cassandra thì ngược lại: liệt kê các câu cần hỏi, rồi thường tạo **mỗi câu một bảng**.

Muốn xem đơn theo ngày thì thêm một bảng nữa, chứa cùng những đơn đó:

```cql
CREATE TABLE orders_by_day (
  ordered_on  date,
  order_id    int,
  customer_id int,
  total       int,
  PRIMARY KEY ((ordered_on), order_id)
);
```

Dữ liệu bị lặp lại, và đó là chủ ý. Cassandra không có JOIN và không có khóa ngoại. Ứng dụng phải ghi vào cả hai bảng và tự giữ cho chúng khớp nhau.

Chọn partition key cần tránh hai điều:

- **Partition lớn mãi.** Nhật ký cảm biến chỉ dùng mã cảm biến làm khóa thì partition phình không ngừng. Thêm ngày vào khóa, `((sensor_id, day), time)`, thì mỗi ngày là một partition mới.
- **Dồn vào một chỗ.** Dùng ngày làm khóa như `orders_by_day` thì mọi đơn hôm nay đều ghi vào cùng một partition. Cửa hàng nhỏ thì không sao, lượng ghi lớn thì máy giữ partition đó quá tải.

## Vì sao ghi nhanh

Khi ghi, Cassandra thêm vào một file nhật ký và cập nhật một bảng trong RAM, rồi báo xong. Dữ liệu trong RAM được xếp sẵn và đẩy ra ổ đĩa thành file mới, không sửa file cũ. Các file được gộp lại sau.

Vì vậy `INSERT` bình thường không kiểm tra dòng đã có hay chưa. Trùng khóa chính thì giá trị mới đè lên giá trị cũ, không báo lỗi như PostgreSQL.

## Consistency level

**Consistency level** là số bản sao phải trả lời thì một lệnh mới được coi là xong. Giả sử mỗi dòng có 3 bản sao:

| Mức | Cần mấy bản trả lời | Đổi lại |
|---|---|---|
| `ONE` | 1 | Nhanh, có thể đọc phải bản cũ |
| `QUORUM` | 2, tức quá nửa | Chậm hơn, hỏng 1 máy vẫn chạy |
| `ALL` | 3 | Hỏng 1 máy là lệnh thất bại |

Ghi và đọc đều dùng `QUORUM` thì hai nhóm luôn có ít nhất một máy chung, nên lượt đọc gặp được bản vừa ghi. Chọn được mức riêng cho từng lệnh.

## Khi nào dùng

Hợp khi ghi rất nhiều, dữ liệu vượt sức một máy, và đã biết rõ sẽ hỏi câu gì: nhật ký, dữ liệu cảm biến, lịch sử tin nhắn.

Không hợp khi cần JOIN, cần báo cáo tùy ý, hoặc dữ liệu vẫn vừa một máy PostgreSQL.

## Ghi nhớ

- Partition key chọn máy, clustering key chọn thứ tự.
- Biết câu truy vấn trước, tạo bảng sau. Lặp dữ liệu là bình thường.
- Consistency level cho chọn giữa nhanh và chắc chắn, theo từng lệnh.

## Tự kiểm tra

<details>
<summary>1. Bảng có khóa chính ((customer_id), ordered_on, order_id). Tìm mọi đơn trong ngày 2026-01-05 được không?</summary>

Không tìm hiệu quả được, vì thiếu partition key `customer_id`. Cần một bảng khác lấy ngày làm partition key.
</details>

<details>
<summary>2. INSERT hai lần cùng một khóa chính thì sao?</summary>

Lần sau đè lên lần trước, không có lỗi trùng khóa. PostgreSQL thì báo lỗi.
</details>

<details>
<summary>3. Có 3 bản sao, ghi ở mức ONE rồi đọc ở mức ONE. Có chắc thấy dữ liệu vừa ghi không?</summary>

Không chắc. Lượt đọc có thể hỏi trúng bản sao chưa nhận được dữ liệu mới.
</details>
