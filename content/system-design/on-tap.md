---
title: "Câu hỏi ôn tập"
seoTitle: "Câu hỏi ôn tập và phỏng vấn system design"
description: "Câu hỏi tự kiểm tra theo từng giai đoạn, có đáp án ẩn, cùng vài câu mở hay gặp khi phỏng vấn system design."
hint: "tự kiểm tra sau mỗi giai đoạn"
group: "guide"
order: 33
stage: 5
---

Trả lời thành lời trước, rồi mới mở đáp án. Câu nào chỉ nhớ được tên công cụ mà không nói được cái giá phải trả thì nên đọc lại bài đó.

## Giai đoạn 0: Nền tảng

<details>
<summary>1. Một API nhận 5 triệu request mỗi ngày. Trung bình bao nhiêu request mỗi giây? Vì sao không thiết kế theo con số đó?</summary>

Một ngày có 86.400 giây, nên trung bình khoảng 58 request/giây. Nhưng tải không chia đều: ban đêm vắng, giờ cao điểm cao hơn nhiều lần. Phải thiết kế theo lúc cao nhất.
</details>

<details>
<summary>2. Client gửi `POST` đặt vé rồi mất mạng trước khi nhận trả lời. Client biết gì về đơn của mình?</summary>

Không biết gì chắc chắn. Có thể request chưa tới, có thể đơn đã tạo mà câu trả lời bị mất. Muốn gửi lại an toàn thì server phải nhận ra đây là cùng một yêu cầu, thường bằng idempotency key.
</details>

<details>
<summary>3. 401 và 403 khác nhau thế nào? Kiểm tra vai trò thôi đã đủ chưa?</summary>

401 là chưa biết bạn là ai, 403 là biết rồi nhưng bạn không có quyền. Kiểm tra vai trò chưa đủ: hai người cùng vai trò USER vẫn không được xem đơn của nhau, nên phải kiểm tra cả quyền sở hữu.
</details>

<details>
<summary>4. Vì sao đoạn "đọc số lượng, nếu còn thì trừ một" sai khi nhiều người mua cùng lúc?</summary>

Hai request có thể cùng đọc được giá trị cũ trước khi bên nào kịp ghi, nên cả hai đều thấy còn hàng. Phải gộp kiểm tra và ghi thành một thao tác không chen vào được, hoặc khóa lại.
</details>

<details>
<summary>5. Connection pool có 20 kết nối, mỗi truy vấn mất 50 ms. Tối đa được bao nhiêu truy vấn mỗi giây?</summary>

20 / 0,05 = 400 truy vấn mỗi giây. Muốn hơn thì phải làm truy vấn nhanh hơn, giảm số truy vấn, hoặc tăng pool nếu database còn sức.
</details>

## Giai đoạn 1: Dữ liệu

<details>
<summary>1. Có index `(user_id, created_at)`. Truy vấn chỉ lọc theo `created_at` có nhanh không?</summary>

Thường là không, vì index xếp theo `user_id` trước. Giống tìm mọi người tên "An" trong danh bạ xếp theo họ.
</details>

<details>
<summary>2. Đã bọc trong transaction ở mức Read Committed, vì sao vẫn có thể bán trùng một ghế?</summary>

Transaction bảo đảm các thay đổi cùng thành công hoặc cùng bị hủy, không bảo đảm người khác không đọc cùng dữ liệu. Hai transaction cùng đọc thấy ghế trống rồi cùng ghi. Cần khóa dòng, cập nhật có điều kiện, hoặc unique index.
</details>

<details>
<summary>3. Thêm read replica có giúp hệ thống ghi nhiều không?</summary>

Không. Mọi thay đổi vẫn đi qua máy chính, và mỗi replica đều phải áp dụng lại toàn bộ thay đổi đó. Replica chỉ giúp phần đọc và dự phòng.
</details>

<details>
<summary>4. Chia bảng đơn hàng theo `event_id` thì gặp chuyện gì khi một sự kiện rất hot mở bán?</summary>

Mọi đơn của sự kiện đó dồn về một shard, shard này quá tải trong khi các shard khác rảnh. Đó gọi là hot partition. Khóa chia phải được chọn theo cách dữ liệu được truy cập, không chỉ theo dung lượng.
</details>

<details>
<summary>5. Khi mạng giữa hai trung tâm dữ liệu bị đứt, CAP buộc bạn chọn giữa hai thứ nào?</summary>

Tiếp tục trả lời nhưng có thể trả dữ liệu cũ (availability), hoặc từ chối trả lời để không bao giờ sai (consistency). Khi mạng bình thường thì không phải chọn giữa hai thứ này, nhưng vẫn phải cân nhắc giữa độ trễ và độ mới của dữ liệu.
</details>

## Giai đoạn 2: Mở rộng

<details>
<summary>1. Kể ba thứ khiến ứng dụng không chạy được nhiều instance.</summary>

Phiên đăng nhập trong RAM, file lưu trên ổ đĩa của máy, và việc chạy theo giờ nằm trong ứng dụng nên chạy trùng trên mọi máy. Bộ đếm và khóa trong bộ nhớ cũng vậy.
</details>

<details>
<summary>2. Hit rate của cache là 80%. Cache chết thì lượt đọc xuống database tăng mấy lần?</summary>

Bình thường database nhận 20% lượt đọc. Cache chết thì nhận 100%, tức là gấp 5 lần. Cần biết trước database có chịu nổi mức đó không.
</details>

<details>
<summary>3. Sửa poster rồi mà người dùng vẫn thấy ảnh cũ. Cách làm nào tránh được từ đầu?</summary>

Đặt tên file theo nội dung, ví dụ có mã băm. Nội dung đổi thì tên đổi, nên không bao giờ phải xóa cache của file cũ.
</details>

<details>
<summary>4. Rate limiting theo IP có gì không ổn?</summary>

Nhiều người thật có thể dùng chung một IP, như trong công ty hay trường học, nên dễ bị chặn oan. Kẻ tấn công thì có thể dùng nhiều IP. Nên kết hợp với tài khoản.
</details>

<details>
<summary>5. API xử lý trung bình 50 ms nhưng người dùng vẫn than chậm. Nên xem con số nào?</summary>

p95 và p99, vì trung bình che mất nhóm bị chậm. Ngoài ra đo ở phía người dùng, vì 50 ms ở server chưa tính thời gian đi về qua mạng và số API mà một trang phải gọi.
</details>

## Giai đoạn 3: Phân tán và tin cậy

<details>
<summary>1. Vì sao phía nhận tin nhắn từ hàng đợi phải chịu được tin trùng?</summary>

Worker có thể làm xong rồi chết trước khi kịp xác nhận. Hàng đợi không biết việc đã xong nên giao lại. Phần lớn hàng đợi bảo đảm "ít nhất một lần", vì vậy xử lý trùng không được gây hại.
</details>

<details>
<summary>2. Vì sao retry nên có thời gian chờ tăng dần và thêm một khoảng ngẫu nhiên?</summary>

Thử lại ngay sẽ dồn thêm tải vào dịch vụ đang yếu. Chờ tăng dần cho nó thời gian hồi phục. Khoảng ngẫu nhiên giúp các client không cùng thử lại vào đúng một thời điểm.
</details>

<details>
<summary>3. Lưu đơn vào database xong rồi gửi tin nhắn sang hàng đợi. Có thể hỏng ở đâu và sửa thế nào?</summary>

Ứng dụng chết giữa hai bước thì đơn có mà tin không bao giờ được gửi. Cách sửa là ghi tin vào bảng outbox trong cùng transaction với đơn, rồi một tiến trình khác đọc bảng đó và gửi đi.
</details>

<details>
<summary>4. Một tiến trình giữ distributed lock bị đứng 30 giây, lock hết hạn sau 10 giây. Chuyện gì có thể xảy ra?</summary>

Tiến trình khác lấy được lock và làm việc. Khi tiến trình đầu tỉnh lại, nó vẫn tưởng mình đang giữ lock và ghi tiếp. Muốn an toàn thì nơi nhận dữ liệu phải kiểm tra một số thứ tự tăng dần (fencing token) và từ chối người cũ.
</details>

<details>
<summary>5. SLO là 99,9% mỗi 30 ngày. Được phép hỏng bao lâu?</summary>

30 ngày có 43.200 phút, 0,1% của nó là 43,2 phút.
</details>

## Câu hỏi mở

Những câu này không có một đáp án đúng. Hãy nói rõ giả định, chọn một hướng, và nêu cái giá của nó.

1. Hệ thống đang chạy tốt với một database. Sếp muốn chuyển sang microservices. Bạn hỏi lại những gì?
2. Trang chủ mất 3 giây để tải. Trình bày cách bạn tìm nguyên nhân, từng bước.
3. Lúc mở bán có 10.000 người giành 500 ghế. Bạn bảo vệ hệ thống ở những lớp nào, và người không mua được sẽ thấy gì?
4. Bạn được chọn giữa hiển thị số ghế trống hơi cũ và một trang tải chậm hơn. Chọn gì, vì sao?
5. Cổng thanh toán trả về timeout. Bạn cho người dùng thấy gì, và hệ thống làm gì tiếp theo?
6. Chỉ được thêm đúng một thứ để hệ thống hiện tại của bạn đáng tin hơn, bạn thêm gì?

Muốn luyện bài thiết kế trọn vẹn, xem [Cách làm bài thiết kế](/system-design/cach-lam-bai-thiet-ke).
