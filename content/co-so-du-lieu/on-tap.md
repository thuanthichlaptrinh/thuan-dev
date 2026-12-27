---
title: "Câu hỏi ôn tập"
seoTitle: "Câu hỏi ôn tập và phỏng vấn cơ sở dữ liệu, SQL"
description: "Câu hỏi tự kiểm tra theo bảy giai đoạn: SQL, thiết kế, window function, index, transaction, vận hành, NoSQL. Có đáp án ẩn."
hint: "tự kiểm tra sau mỗi giai đoạn"
group: "guide"
order: 44
stage: 7
---

Trả lời thành lời trước, rồi mới mở đáp án. Câu nào vướng thì quay lại bài đó, theo [lộ trình](/co-so-du-lieu/lo-trinh).

## Giai đoạn 1: Nền tảng và SQL cơ bản

<details>
<summary>1. `WHERE` khác `HAVING` ở đâu?</summary>

`WHERE` lọc từng dòng trước khi gom nhóm, nên không dùng được `COUNT` hay `SUM`. `HAVING` lọc các nhóm sau khi gom. Điều kiện nào viết được ở `WHERE` thì viết ở `WHERE`.
</details>

<details>
<summary>2. Liệt kê mọi khách kèm số đơn, khách chưa mua thì hiện 0. Viết thế nào?</summary>

`customers LEFT JOIN orders`, gom theo khách, rồi đếm `COUNT(orders.id)`. Đếm bằng `COUNT(*)` thì khách chưa mua ra 1, vì vẫn có một dòng với phần bên phải trống.
</details>

<details>
<summary>3. Cột `email` có dòng NULL. `WHERE email <> 'an@example.com'` có lấy các dòng đó không?</summary>

Không. So sánh với NULL ra "không biết", mà `WHERE` chỉ giữ dòng chắc chắn đúng. Muốn lấy cả chúng thì dùng `IS DISTINCT FROM`.
</details>

<details>
<summary>4. Nối `orders` với `order_items` rồi `COUNT(*)`. Vì sao ra nhiều hơn số đơn?</summary>

Vì mỗi đơn hiện một lần cho mỗi món. Sau khi nối, một dòng là một món, không phải một đơn. Dùng `COUNT(DISTINCT orders.id)`.
</details>

## Giai đoạn 2: Thiết kế CSDL

<details>
<summary>1. Vì sao liên kết n-n cần thêm một bảng nối?</summary>

Khóa ngoại chỉ giữ được một mã, nên đặt ở bên nào cũng thiếu. Bảng nối ghi mỗi cặp thành một dòng, và giữ luôn thông tin của cặp đó, như số lượng.
</details>

<details>
<summary>2. Bảng `order_items` có thêm cột ngày đặt hàng. Vi phạm dạng chuẩn nào, sửa ra sao?</summary>

2NF, vì ngày đặt chỉ phụ thuộc vào `order_id`, một phần của khóa. Chuyển cột này về bảng `orders`.
</details>

<details>
<summary>3. Muốn lưu sẵn số sao trung bình trong bảng `products` thì phải chuẩn bị gì?</summary>

Đo trước để chắc việc tính bằng truy vấn là chậm. Chọn cách giữ số khớp, như trigger hoặc cập nhật trong cùng transaction. Có sẵn câu tìm chỗ lệch và câu tính lại từ bảng đánh giá.
</details>

## Giai đoạn 3: SQL nâng cao

<details>
<summary>1. Khi nào chọn CTE, khi nào chọn view?</summary>

CTE khi kết quả chỉ cần trong một câu lệnh. View khi nhiều câu lệnh hoặc nhiều người cùng dùng một truy vấn.
</details>

<details>
<summary>2. Lấy đơn mới nhất của mỗi khách bằng cách nào?</summary>

Trong một CTE, dùng `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_on DESC, id DESC)`. Ở câu ngoài, giữ các dòng có hạng bằng 1.
</details>

<details>
<summary>3. Giá không được âm. Dùng trigger hay `CHECK`?</summary>

`CHECK`. Quy tắc nằm ngay trong định nghĩa bảng, ngắn và dễ thấy. Trigger dành cho việc ràng buộc không làm được, như ghi lịch sử.
</details>

## Giai đoạn 4: Index và tối ưu

<details>
<summary>1. Index giúp tìm nhanh bằng cách nào?</summary>

Index lưu các giá trị đã xếp thứ tự, kèm địa chỉ của dòng, trong một cái cây thấp. Database đi từ gốc xuống lá qua vài page, rồi đọc đúng các page chứa dòng cần tìm, thay vì đọc cả bảng.
</details>

<details>
<summary>2. Truy vấn lọc `customer_id = 42` và sắp theo `created_at`. Nên tạo index nào?</summary>

`(customer_id, created_at)`. Cột so sánh bằng đứng trước. Trong phần của khách 42, các đơn đã xếp sẵn theo thời gian, nên không cần bước sắp xếp.
</details>

<details>
<summary>3. `EXPLAIN ANALYZE` cho thấy `Rows Removed by Filter` gần 2 triệu, kết quả chỉ có 19 dòng. Nói lên điều gì?</summary>

Database đọc gần 2 triệu dòng rồi bỏ đi. Thường là thiếu index, hoặc điều kiện bọc cột trong hàm nên không dùng được index.
</details>

## Giai đoạn 5: Transaction và đồng thời

<details>
<summary>1. Hai người cùng chạy `UPDATE products SET stock = stock - 1 WHERE id = 6` ở mức Read Committed. Có bị lost update không?</summary>

Không. Câu thứ hai chờ khóa dòng, rồi trừ từ số mới nhất. Lost update xảy ra khi đọc ra ngoài, tính, rồi ghi lại một con số cố định.
</details>

<details>
<summary>2. Vì sao một transaction mở suốt nhiều giờ có hại dù nó chỉ đọc?</summary>

Nó có thể còn cần các phiên bản cũ, nên `VACUUM` không được dọn chúng và bảng to dần. Nếu nó đã sửa dòng nào thì còn giữ khóa, bắt người khác chờ.
</details>

<details>
<summary>3. Báo cáo cuối tháng gồm năm câu `SELECT` phải khớp số với nhau. Làm thế nào?</summary>

Đặt cả năm câu trong một transaction ở mức Repeatable Read. Chúng dùng chung một bản chụp dữ liệu.
</details>

## Giai đoạn 6: Vận hành và bảo mật

<details>
<summary>1. RPO và RTO khác nhau thế nào?</summary>

RPO là lượng dữ liệu tối đa chấp nhận mất, tính bằng thời gian. RTO là thời gian ngừng chạy tối đa chấp nhận được.
</details>

<details>
<summary>2. Vì sao truy vấn tham số hóa chặn được SQL injection?</summary>

Câu lệnh và giá trị được gửi riêng, database hiểu câu lệnh trước khi nhận giá trị. Giá trị chỉ là dữ liệu, không thể thành lệnh.
</details>

<details>
<summary>3. Sau failover, vì sao không được bật primary cũ lên như trước?</summary>

Hai máy cùng nhận lệnh ghi thì dữ liệu tách thành hai nhánh, gọi là split brain. Máy cũ phải được dựng lại làm replica của primary mới.
</details>

<details>
<summary>4. Bảng chia partition theo `ordered_on`. Vì sao không thể chỉ đặt `id` làm khóa chính?</summary>

Mỗi partition có index riêng, nên database chỉ kiểm tra được trùng trong từng phần. Khóa chính phải chứa cả `ordered_on`.
</details>

## Giai đoạn 7: NoSQL và phân tán

<details>
<summary>1. Vì sao với Cassandra phải biết trước câu truy vấn, còn với PostgreSQL thì không?</summary>

Cassandra chỉ đọc nhanh khi có partition key, nên mỗi kiểu câu hỏi thường cần một bảng xếp sẵn. PostgreSQL cho nối bảng, lọc theo cột bất kỳ và thêm index sau.
</details>

<details>
<summary>2. Replication và sharding khác nhau thế nào? Vì sao hệ thống lớn dùng cả hai?</summary>

Replication chép cùng dữ liệu ra nhiều máy, giúp đọc nhiều và phòng khi máy hỏng. Sharding chia dữ liệu khác nhau ra nhiều máy, giúp chứa và ghi nhiều hơn. Dùng cả hai thì mỗi shard vẫn còn bản sao khi một máy hỏng.
</details>

<details>
<summary>3. Mạng giữa hai bản sao bị đứt. Đếm lượt thích nên chọn C hay A?</summary>

Chọn A. Hai bên cứ nhận tiếp rồi cộng lại sau, con số lệch một lúc không gây hại. Từ chối người dùng thì tệ hơn.
</details>
