---
title: "Lộ trình"
seoTitle: "Lộ trình học system design từ nền tảng cho dev"
description: "Thứ tự nên học system design, từ nền tảng tới bài thiết kế hoàn chỉnh, kèm mốc để biết khi nào nên đi tiếp."
hint: "thứ tự học và mốc từng giai đoạn"
group: "guide"
order: 34
stage: 5
---

## Cần biết trước

- Viết được một ứng dụng web đơn giản có API và database, bằng bất kỳ ngôn ngữ nào.
- SQL cơ bản: `SELECT`, `JOIN`, `INSERT`, `UPDATE`.
- Dùng được dòng lệnh và chạy được một container bằng Docker.

Chưa cần biết Redis, Kafka hay Kubernetes. Các bài sẽ giới thiệu khi có vấn đề cần tới chúng.

## Các giai đoạn

Mỗi giai đoạn dựa trên giai đoạn trước. Nếu đã đi làm một thời gian, bạn có thể làm thử phần [Câu hỏi ôn tập](/system-design/on-tap) rồi bắt đầu từ giai đoạn đầu tiên còn vướng.

### Giai đoạn 0: Nền tảng

- [ ] [System design là gì](/system-design/system-design-la-gi): các từ sẽ gặp liên tục và cách nghĩ theo đánh đổi
- [ ] [Ước lượng tải](/system-design/uoc-luong-tai): tính request mỗi giây, dung lượng, băng thông
- [ ] [Mạng và HTTP](/system-design/mang-va-http): chuyện gì xảy ra khi gọi một URL
- [ ] [Thiết kế API](/system-design/thiet-ke-api): tài nguyên, mã trạng thái, phân trang
- [ ] [Bảo mật cơ bản](/system-design/bao-mat): xác thực, phân quyền, giữ mật khẩu
- [ ] [Concurrency và I/O](/system-design/concurrency-va-io): race condition, connection pool

**Đạt khi:** nhìn một tính năng, bạn ước lượng được tải của nó và chỉ ra chỗ sẽ sai khi hai người thao tác cùng lúc.

### Giai đoạn 1: Dữ liệu

- [ ] [Database và index](/system-design/database-va-index): thiết kế bảng, đọc kết quả `EXPLAIN`
- [ ] [Transaction và lock](/system-design/transaction-va-lock): giữ dữ liệu đúng khi nhiều người ghi
- [ ] [SQL và NoSQL](/system-design/sql-va-nosql): chọn loại database theo cách truy cập
- [ ] [Replication](/system-design/replication): thêm bản sao để đọc và dự phòng
- [ ] [Sharding](/system-design/sharding): chia dữ liệu ra nhiều máy
- [ ] [CAP và consistency](/system-design/cap-va-consistency): dữ liệu được phép cũ tới mức nào

**Đạt khi:** 100 request cùng giành một ghế thì đúng một request thành công, và bạn giải thích được vì sao.

### Giai đoạn 2: Mở rộng

- [ ] [Mở rộng hệ thống](/system-design/mo-rong-he-thong): scale dọc, scale ngang, stateless
- [ ] [Load balancer](/system-design/load-balancer): chia request, bỏ qua máy hỏng
- [ ] [Cache](/system-design/cache): cache-aside, TTL, xóa cache
- [ ] [CDN và object storage](/system-design/cdn-va-object-storage): đưa file ra khỏi ứng dụng
- [ ] [Rate limiting](/system-design/rate-limiting): giới hạn từng người
- [ ] [Đo lường và load test](/system-design/do-luong): p95, nút thắt, k6

**Đạt khi:** bạn có bảng so sánh p95 và throughput trước và sau khi thêm cache, và tắt một instance hoặc tắt Redis thì API đọc vẫn trả kết quả đúng.

### Giai đoạn 3: Phân tán và tin cậy

- [ ] [Message queue](/system-design/message-queue): đẩy việc ra xử lý sau
- [ ] [Idempotency và retry](/system-design/idempotency-va-retry): gửi lại mà không làm hai lần
- [ ] [Timeout và circuit breaker](/system-design/timeout-va-circuit-breaker): không để một lỗi kéo sập tất cả
- [ ] [Outbox và saga](/system-design/outbox-va-saga): giữ dữ liệu khớp nhau giữa nhiều nơi
- [ ] [Distributed lock](/system-design/distributed-lock): một việc chỉ một máy làm
- [ ] [Microservices](/system-design/microservices): khi nào tách, tách theo đâu
- [ ] [SLO và giám sát](/system-design/slo-va-giam-sat): biết hệ thống hỏng trước người dùng

**Đạt khi:** gửi lại request thanh toán không trừ tiền hai lần, và tắt hàng đợi rồi bật lại không làm mất email nào.

### Giai đoạn 4: Bài thiết kế

- [ ] [Cách làm bài thiết kế](/system-design/cach-lam-bai-thiet-ke): khung chung cho mọi bài
- [ ] [Hệ thống đặt vé](/system-design/dat-ve): tranh chấp ghế và giờ mở bán
- [ ] [Rút gọn link](/system-design/url-shortener): đọc rất nhiều, ghi ít
- [ ] [News feed](/system-design/news-feed): một bài đăng tới nhiều người theo dõi
- [ ] [Chat](/system-design/chat): kết nối giữ lâu, tin nhắn đúng thứ tự
- [ ] [Hệ thống thông báo](/system-design/thong-bao): nhiều kênh, không gửi trùng
- [ ] [Thanh toán](/system-design/thanh-toan): tiền không được sai

**Đạt khi:** trong khoảng 45 phút, bạn đi được từ yêu cầu tới sơ đồ, tự chỉ ra điểm nghẽn và nói được cái giá của từng lựa chọn.

### Tổng hợp

- [ ] [Chọn giải pháp](/system-design/chon-giai-phap): tra từ vấn đề ra bài cần đọc
- [ ] [Câu hỏi ôn tập](/system-design/on-tap): tự kiểm tra từng giai đoạn

## Cách học một bài

1. Đọc phần **Vấn đề**, thử tự nghĩ cách giải quyết trước khi đọc tiếp.
2. Vẽ lại sơ đồ bằng tay, không nhìn bài. Mũi tên nào không giải thích được thì đọc lại phần đó.
3. Đọc kỹ **Đánh đổi** và **Khi nào chưa cần**. Đây là phần phân biệt người hiểu với người chỉ nhớ tên.
4. Trả lời **Tự kiểm tra** thành lời trước khi mở đáp án.
5. Làm thử trên một dự án thật, dù nhỏ.

## Học bằng một dự án

Chỉ đọc thì rất dễ tưởng là đã hiểu. Hãy chọn **một** dự án rồi nâng cấp dần theo từng giai đoạn. Hệ thống đặt vé hợp vì vấn đề nào cũng xuất hiện tự nhiên:

| Giai đoạn | Làm gì | Cố ý làm hỏng |
|---|---|---|
| 0 và 1 | Đăng ký, đăng nhập, xem sự kiện, đặt ghế, hủy đơn | Cho 100 request cùng đặt một ghế khi chưa có khóa |
| 2 | Đo trước, rồi thêm cache, chạy nhiều instance, giới hạn API đăng nhập | Tắt Redis khi đang có tải, tắt một instance giữa chừng |
| 3 | Giữ ghế 10 phút, thanh toán giả lập, gửi vé qua email | Tắt worker hoặc hàng đợi giữa chừng, gửi lại cùng một request thanh toán |

Phần "cố ý làm hỏng" quan trọng nhất. Thấy ghế bị bán trùng trên chính máy mình thì sẽ nhớ lâu hơn đọc mười bài về lock.

Mỗi lần chọn một cách làm, viết lại nửa trang: bối cảnh, các phương án, quyết định, hệ quả. Loại ghi chép này gọi là **ADR** (Architecture Decision Record). Vài tháng sau bạn sẽ cần tới nó.

## Đọc thêm

- [Use The Index, Luke](https://use-the-index-luke.com): index giải thích kỹ, dễ đọc.
- [system-design-primer](https://github.com/donnemartin/system-design-primer): tổng hợp khái niệm và bài thiết kế, miễn phí.
- *System Design Interview* tập 1 và 2 (Alex Xu): nhiều bài thiết kế, hợp để luyện phỏng vấn.
- *Designing Data-Intensive Applications* (Martin Kleppmann): sách nên đọc nhất về dữ liệu và hệ phân tán. Đọc sau khi xong giai đoạn 1.
- [Site Reliability Engineering](https://sre.google/books/) (Google): SLO, giám sát, xử lý sự cố. Đọc miễn phí trên web.
- [MIT 6.5840 Distributed Systems](https://pdos.csail.mit.edu/6.824/): bài giảng và lab, dành cho người muốn đi sâu.
