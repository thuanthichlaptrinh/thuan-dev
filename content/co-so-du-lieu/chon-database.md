---
title: "Chọn database nào"
seoTitle: "Chọn database nào? Khi nào PostgreSQL đủ, khi nào thêm NoSQL"
description: "Bắt đầu với PostgreSQL và chỉ thêm database khác khi có lý do rõ. Bài này có bảng lựa chọn, câu cần tự hỏi và bốn tình huống tập lập luận."
hint: "bài toán, lựa chọn, lý do"
group: "nosql"
order: 42
stage: 6
---

## Khái niệm

**Chọn database** là tìm loại khớp với cách dữ liệu được ghi, được đọc, và mức thiệt hại khi dữ liệu sai hoặc mất.

## Bắt đầu với PostgreSQL

Khi chưa có lý do rõ ràng để chọn loại khác, hãy dùng một database quan hệ. Loạt bài này dùng PostgreSQL, vì ba lẽ:

- **Hỏi được câu chưa nghĩ tới.** Dự án mới thường chưa biết sau này cần báo cáo gì.
- **Giữ dữ liệu đúng.** Có ràng buộc, khóa ngoại và transaction.
- **Làm được nhiều việc.** Có [JSONB](/co-so-du-lieu/jsonb) cho dữ liệu linh hoạt, tìm kiếm theo từ, và [partition](/co-so-du-lieu/partition) cho bảng lớn.

Đội đã quen MySQL thì chọn MySQL cũng hợp lý.

## Bài toán và lựa chọn

| Bài toán | Lựa chọn | Lý do |
|---|---|---|
| Đơn hàng, tiền, tài khoản | PostgreSQL | Cần transaction và ràng buộc |
| Cache, mã xác nhận, đếm nhanh | [Redis](/co-so-du-lieu/redis) | Lấy theo khóa, tự hết hạn |
| Tài liệu lồng nhau, luôn đọc cả cụm | [MongoDB](/co-so-du-lieu/mongodb), hoặc JSONB | Không phải ghép bảng |
| Ghi rất nhiều, vượt sức một máy | [Cassandra](/co-so-du-lieu/cassandra) | Chia dữ liệu ra nhiều máy sẵn |
| Quan hệ đi nhiều bước | [Neo4j](/co-so-du-lieu/neo4j) | Đi theo đường nối có sẵn |
| Báo cáo trên dữ liệu rất lớn | [Kho dữ liệu](/co-so-du-lieu/oltp-va-olap) | Lưu theo cột, không ảnh hưởng việc bán |

Còn tùy lượng dữ liệu: nhỏ thì PostgreSQL thường lo được cả sáu dòng.

## Thêm một database thì trả giá gì

- Thêm một hệ thống phải cài, sao lưu, nâng cấp và giám sát.
- Dữ liệu nằm hai nơi thì có lúc lệch nhau. Không có transaction chung cho cả hai.
- Cả đội phải học thêm một công cụ.

Nếu vẫn thêm, phải nói rõ **bản nào là bản gốc**. Bản còn lại là bản sao, lệch hoặc hỏng thì dựng lại từ bản gốc.

## Câu cần tự hỏi trước khi thêm

1. Vấn đề đang có thật và đo được, hay chỉ là "sau này lớn thì sao"?
2. Đã đọc [EXPLAIN](/co-so-du-lieu/doc-explain), thêm index và sửa truy vấn chưa?
3. PostgreSQL có sẵn tính năng cho việc này không?
4. Đã biết trước mình sẽ hỏi dữ liệu những câu gì chưa?
5. Dữ liệu này mất hoặc cũ vài phút thì có sao không?
6. Ai sẽ sửa khi nó hỏng?

Câu 2 hoặc câu 3 giải quyết xong thì dừng lại ở đó. Câu 6 chưa có người trả lời thì chưa nên thêm.

## Thực hành

Với mỗi tình huống, hãy tự viết ra ba điều trước khi mở đáp án: đọc ghi thế nào, mất dữ liệu thì sao, và chọn loại nào.

### 1. Giỏ hàng

Cửa hàng có vài nghìn khách mỗi ngày. Khách đăng nhập, thêm món vào giỏ, có khi vài hôm sau mới quay lại mua trên máy khác.

<details>
<summary>Gợi ý lập luận</summary>

- **Đọc ghi:** luôn theo mã khách, mỗi lần vài dòng. Vài nghìn khách một ngày là tải nhẹ.
- **Mất dữ liệu:** không mất tiền, nhưng khách bực và có thể bỏ mua.
- **Chọn: PostgreSQL.** Tạo một bảng `cart_items` gồm mã khách, mã sản phẩm, số lượng. Khóa ngoại bảo đảm sản phẩm có thật, và lúc đặt đơn thì chuyển giỏ thành đơn trong một transaction.

Redis hợp khi giỏ hàng là dữ liệu tạm hoặc lượt đọc ghi quá lớn. Ở đây chưa có dấu hiệu nào như vậy.
</details>

### 2. Nhật ký cảm biến

Có 200.000 cảm biến, mỗi cái gửi số đo mỗi giây. Người dùng chỉ xem số đo của một cảm biến trong một ngày. Dữ liệu giữ một năm.

<details>
<summary>Gợi ý lập luận</summary>

- **Đọc ghi:** 200.000 lượt ghi mỗi giây, khoảng 17 tỷ dòng mỗi ngày. Đọc luôn theo một kiểu: một cảm biến, một ngày. Dữ liệu gần như không sửa.
- **Mất dữ liệu:** thiếu vài số đo thì biểu đồ vẫn dùng được.
- **Chọn: Cassandra** hoặc loại tương tự. Partition key là `(sensor_id, day)`, clustering key là thời gian. Dữ liệu chia đều ra nhiều máy, mỗi lượt xem chỉ đọc một partition.

Nếu chỉ có 200 cảm biến và mỗi phút gửi một lần, đó là khoảng 3 dòng mỗi giây. PostgreSQL với bảng chia theo tháng là quá đủ.
</details>

### 3. Gợi ý bạn bè

Mạng xã hội muốn gợi ý "người bạn có thể quen", dựa trên bạn chung, cùng trường, cùng nơi làm, đi tới ba bước.

<details>
<summary>Gợi ý lập luận</summary>

- **Đọc ghi:** mỗi câu hỏi đi qua nhiều bước và nhiều loại quan hệ.
- **Mất dữ liệu:** gợi ý là thứ tính lại được từ danh sách bạn bè.
- **Chọn: Neo4j cho phần gợi ý**, chép dữ liệu sang từ PostgreSQL. Tài khoản và danh sách bạn bè gốc vẫn ở PostgreSQL.

Nếu chỉ cần "bạn của bạn", tức là hai bước, hãy thử một câu JOIN trên bảng `friendships` có index trước.
</details>

### 4. Báo cáo doanh thu

Cửa hàng có 2 triệu đơn. Mỗi sáng, quản lý xem doanh thu theo tháng và theo danh mục. Câu truy vấn mất 20 giây.

<details>
<summary>Gợi ý lập luận</summary>

- **Đọc ghi:** đây là việc kiểu OLAP, nhưng mới 2 triệu đơn và mỗi ngày xem một lần.
- **Dữ liệu cũ:** số liệu tới hết hôm qua là chấp nhận được.
- **Chọn: vẫn là PostgreSQL.** Đọc EXPLAIN xem chậm ở đâu. Sau đó tạo [materialized view](/co-so-du-lieu/view) chứa kết quả đã tính, làm mới mỗi đêm. Buổi sáng chỉ đọc vài chục dòng có sẵn.

Lập kho dữ liệu khi cần ghép thêm nguồn khác, hoặc khi dữ liệu lớn hơn nhiều.
</details>

## Ghi nhớ

- Bắt đầu với một database quan hệ, thêm loại khác khi có vấn đề đo được.
- Chọn theo cách đọc ghi và hậu quả khi mất dữ liệu.
- Dữ liệu nằm nhiều nơi thì phải có đúng một bản gốc.

## Tự kiểm tra

<details>
<summary>1. Trang web tải chậm, có người đề nghị đổi sang MongoDB. Bạn làm gì trước?</summary>

Tìm xem chậm ở đâu: đọc EXPLAIN của các câu chậm, kiểm tra index. Truy vấn viết sai thì đổi database cũng không chữa được.
</details>

<details>
<summary>2. Dùng cả PostgreSQL và Redis, hai bên ghi giá khác nhau. Tin bên nào?</summary>

Tin PostgreSQL nếu nó được chọn làm bản gốc. Bản trong Redis là bản sao, xóa đi rồi nạp lại.
</details>

<details>
<summary>3. Sản phẩm có thông số khác nhau theo từng loại. Có cần thêm MongoDB không?</summary>

Thường là không. Một cột JSONB trong bảng `products` giữ được phần thông số khác nhau, các phần còn lại vẫn là cột bình thường.
</details>
