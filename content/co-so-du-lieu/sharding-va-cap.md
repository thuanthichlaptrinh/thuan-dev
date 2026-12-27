---
title: "Sharding và CAP"
seoTitle: "Sharding là gì? Shard key, định lý CAP, eventual consistency"
description: "Sharding chia dữ liệu ra nhiều máy. Bài này giải thích shard key, những việc trở nên khó, định lý CAP và eventual consistency."
hint: "shard key, C hay A, trễ"
group: "nosql"
order: 40
stage: 6
---

## Khái niệm

**Sharding** là chia dữ liệu của một database ra nhiều máy, mỗi máy giữ một phần khác nhau. Mỗi phần gọi là một **shard**.

Ba từ dễ nhầm:

| Tên | Nghĩa là |
|---|---|
| [Partition](/co-so-du-lieu/partition) | Trong PostgreSQL: chia một bảng thành nhiều phần, vẫn trên một máy |
| [Replication](/co-so-du-lieu/replication) | Chép **cùng** dữ liệu ra nhiều máy |
| Sharding | Mỗi máy giữ dữ liệu **khác nhau** |

Replication giúp đọc được nhiều hơn và phòng khi máy hỏng, nhưng máy nào cũng phải ghi toàn bộ. Sharding chia nhỏ cả dung lượng lẫn lượng ghi. Hệ thống lớn dùng cả hai: mỗi shard có thêm vài bản sao.

## Shard key

**Shard key** là cột dùng để quyết định dòng nằm ở shard nào.

```flow
app: Ứng dụng (service) @ 0,0.5
r*: Bộ định tuyến (balancer) @ 1,0.5 | xem customer_id
s0: Shard 0 (database) @ 2,0 | khách 2, 4, 6
s1: Shard 1 (database) @ 2,1 | khách 1, 3, 5
app -> r
r -> s0
r -> s1
caption: Biết mã khách là biết phải hỏi shard nào.
```

Cách chia đơn giản nhất là lấy phần dư của phép chia. Có 2 shard thì dùng `customer_id % 2`:

```sql
SELECT customer_id % 2 AS shard, COUNT(*) AS so_don
FROM orders
GROUP BY shard
ORDER BY shard;
```

```text
 shard | so_don
-------+--------
     0 |      4
     1 |      6
(2 rows)
```

Một shard key tốt có ba điều:

- **Nhiều giá trị khác nhau**, để chia được nhỏ. Cột `status` chỉ có ba giá trị nên không dùng được.
- **Chia đều.** Một giá trị chiếm phần lớn dữ liệu thì một máy vẫn phải gánh gần hết.
- **Có mặt trong hầu hết câu truy vấn**, để mỗi câu chỉ hỏi một shard.

## Những việc trở nên khó

- **Câu hỏi không có shard key.** "Có bao nhiêu đơn trong tháng 3" phải hỏi mọi shard rồi cộng lại.
- **JOIN giữa các shard.** Hai dòng cần nối nằm ở hai máy, phải gửi dữ liệu qua mạng.
- **Transaction qua nhiều shard.** Các máy phải thống nhất với nhau, chậm hơn và nhiều chỗ hỏng hơn.
- **Không trùng trên toàn hệ thống.** Mỗi máy chỉ tự kiểm tra được phần của mình.
- **Thêm shard.** Cách chia đổi thì nhiều dữ liệu phải chuyển sang máy khác.

Thử điều cuối: từ 2 shard lên 3 shard, bao nhiêu khách phải chuyển máy?

```sql
SELECT COUNT(*) AS tong,
       COUNT(*) FILTER (WHERE id % 2 <> id % 3) AS phai_chuyen
FROM customers;
```

```text
 tong | phai_chuyen
------+-------------
    6 |           4
(1 row)
```

Bốn trên sáu khách phải chuyển, chỉ vì thêm một máy. Hệ thống thật dùng những cách chia ít phải chuyển hơn, xem bài [Sharding](/system-design/sharding).

Vì những cái giá này, sharding là bước cuối. Thử trước: thêm index, sửa truy vấn, máy mạnh hơn, replica để đọc, partition.

## Định lý CAP

Khi dữ liệu có bản sao ở nhiều máy, sẽ có lúc các máy không liên lạc được với nhau dù vẫn đang chạy. Tình huống này gọi là **chia cắt mạng** (network partition). Từ partition ở đây không liên quan tới chia bảng.

**Định lý CAP** nói: khi mạng bị chia cắt, hệ thống chỉ giữ được một trong hai điều sau.

- **C, consistency** (nhất quán): mọi lượt đọc thấy lượt ghi mới nhất.
- **A, availability** (sẵn sàng): mọi máy còn chạy đều trả lời được, không báo lỗi.

Chữ **P**, partition tolerance, là việc hệ thống vẫn hoạt động khi mạng bị chia cắt.

Ví dụ: còn một chiếc Laptop Gió Pro, hai máy giữ bản sao và mất liên lạc với nhau. Có khách ở máy B hỏi mua.

| Chọn | Máy B làm gì | Cái giá |
|---|---|---|
| **C** | Từ chối, vì không chắc máy A đã bán chưa | Khách gặp lỗi |
| **A** | Vẫn bán theo bản mình có | Có thể bán trùng, phải xử lý sau |

Câu "chọn hai trong ba" dễ gây hiểu nhầm. Mạng đứt là chuyện tự xảy ra, bạn không chọn được. Bạn chỉ chọn C hoặc A **trong lúc đứt**. Khi mạng bình thường, CAP không bắt bỏ điều nào.

Database chạy trên một máy, không có bản sao, thì CAP không áp dụng. Chữ C này cũng khác chữ C trong [ACID](/co-so-du-lieu/transaction-va-acid), vốn nói về ràng buộc dữ liệu.

## Eventual consistency

**Eventual consistency** (nhất quán sau cùng) nghĩa là: nếu ngừng ghi, thì sau một lúc mọi bản sao sẽ giống nhau. Trong lúc chờ, có thể đọc phải bản cũ.

- **Chấp nhận được:** lượt xem sản phẩm, lượt thích, mô tả sản phẩm.
- **Không nên:** số dư, số hàng còn lại lúc chốt đơn.

Lựa chọn này theo từng loại dữ liệu, không phải cho cả hệ thống. Các mức nằm ở giữa có trong bài [CAP và consistency](/system-design/cap-va-consistency).

## Ghi nhớ

- Sharding chia dữ liệu khác nhau ra nhiều máy, theo shard key.
- Câu truy vấn có shard key thì nhanh, không có thì phải hỏi mọi shard.
- CAP: khi mạng bị chia cắt, chọn trả lời đúng hoặc luôn trả lời.

## Tự kiểm tra

<details>
<summary>1. Database đầy ổ đĩa vì quá nhiều dữ liệu. Thêm replica có giúp không?</summary>

Không. Mỗi replica giữ toàn bộ dữ liệu nên cũng cần ngần ấy chỗ. Sharding mới chia nhỏ dữ liệu.
</details>

<details>
<summary>2. Chia đơn hàng theo customer_id. Câu nào nhanh: đơn của khách 1, hay đơn của ngày hôm nay?</summary>

Đơn của khách 1, vì chỉ cần hỏi một shard. Đơn hôm nay nằm rải ở mọi shard.
</details>

<details>
<summary>3. Mạng giữa các máy đang bình thường. CAP có bắt chọn giữa C và A không?</summary>

Không. CAP chỉ bắt chọn khi mạng bị chia cắt.
</details>
