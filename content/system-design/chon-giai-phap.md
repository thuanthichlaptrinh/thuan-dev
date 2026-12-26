---
title: "Chọn giải pháp"
seoTitle: "Hệ thống chậm, quá tải: nên dùng giải pháp nào?"
description: "Tra từ vấn đề đang gặp ra bài cần đọc, phân biệt các cặp dễ nhầm và biết nên thêm thứ gì trước."
hint: "tra từ vấn đề ra giải pháp"
group: "guide"
order: 32
stage: 5
---

## 1. Chọn giải pháp theo vấn đề

Bắt đầu từ triệu chứng, đừng bắt đầu từ công cụ.

| Bạn đang gặp | Xem xét |
|---|---|
| Không biết hệ thống cần chịu bao nhiêu request, bao nhiêu dung lượng | [Ước lượng tải](/system-design/uoc-luong-tai) |
| API xử lý nhanh mà người dùng ở xa vẫn thấy chậm | [Mạng và HTTP](/system-design/mang-va-http) |
| Danh sách trả về quá dài, phân trang càng sâu càng chậm | [Thiết kế API](/system-design/thiet-ke-api) |
| Người này xem hoặc hủy được đơn của người khác | [Bảo mật cơ bản](/system-design/bao-mat) |
| Kết quả lúc đúng lúc sai khi nhiều request chạy cùng lúc | [Concurrency và I/O](/system-design/concurrency-va-io) |
| Truy vấn chậm dần khi bảng lớn lên | [Database và index](/system-design/database-va-index) |
| Hai người cùng mua được một món cuối cùng | [Transaction và lock](/system-design/transaction-va-lock) |
| Phân vân nên dùng PostgreSQL hay MongoDB | [SQL và NoSQL](/system-design/sql-va-nosql) |
| Database chính quá tải vì lượt đọc, hoặc hỏng là mất hết | [Replication](/system-design/replication) |
| Một database không chứa nổi dữ liệu hoặc không kịp ghi | [Sharding](/system-design/sharding) |
| Vừa ghi xong đọc lại thấy dữ liệu cũ | [CAP và consistency](/system-design/cap-va-consistency) |
| Một máy chủ không đủ sức, thêm máy thì mất phiên đăng nhập | [Mở rộng hệ thống](/system-design/mo-rong-he-thong) |
| Có nhiều instance, cần chia request và bỏ qua máy hỏng | [Load balancer](/system-design/load-balancer) |
| Database chậm vì quá nhiều lượt đọc giống nhau | [Cache](/system-design/cache) |
| Ảnh và file làm chậm máy chủ ứng dụng | [CDN và object storage](/system-design/cdn-va-object-storage) |
| Bot hoặc một người gửi quá nhiều request | [Rate limiting](/system-design/rate-limiting) |
| Thấy chậm nhưng không biết nghẽn ở đâu | [Đo lường và load test](/system-design/do-luong) |
| Người dùng phải chờ việc làm sau được, như gửi email | [Message queue](/system-design/message-queue) |
| Client gửi lại request, đơn bị tạo hoặc trừ tiền hai lần | [Idempotency và retry](/system-design/idempotency-va-retry) |
| Một dịch vụ ngoài bị treo kéo theo cả hệ thống | [Timeout và circuit breaker](/system-design/timeout-va-circuit-breaker) |
| Đã lưu đơn nhưng tin nhắn không gửi đi, dữ liệu hai nơi lệch nhau | [Outbox và saga](/system-design/outbox-va-saga) |
| Việc chạy theo giờ bị chạy trùng trên nhiều máy | [Distributed lock](/system-design/distributed-lock) |
| Nhiều nhóm sửa chung một ứng dụng, deploy phải chờ nhau | [Microservices](/system-design/microservices) |
| Người dùng báo lỗi trước khi mình biết | [SLO và giám sát](/system-design/slo-va-giam-sat) |

## 2. Các cặp dễ nhầm

### Scale dọc và scale ngang

- **Scale dọc:** một máy mạnh hơn. Không phải sửa code, có giới hạn, hỏng là ngừng.
- **Scale ngang:** nhiều máy hơn. Ứng dụng phải stateless, hỏng một máy vẫn chạy.

Ứng dụng web nên sẵn sàng để scale ngang. Database thường scale dọc trước.

### Replication và sharding

| | Replication | Sharding |
|---|---|---|
| Mỗi máy giữ | Toàn bộ dữ liệu, giống nhau | Một phần dữ liệu, khác nhau |
| Giúp cho | Đọc nhiều, dự phòng khi hỏng | Ghi nhiều, dữ liệu quá lớn |
| Không giúp | Ghi nhiều: máy nào cũng phải ghi lại hết | Dự phòng: mất một shard là mất phần đó |

Hệ thống lớn dùng cả hai: chia thành nhiều shard, mỗi shard có bản sao riêng.

### Cache và read replica

Cả hai đều giảm tải đọc cho database chính.

- **Cache** giữ *kết quả* đã tính sẵn. Rất nhanh, nhưng chỉ có ích khi cùng một thứ được hỏi lại, và bạn phải tự lo việc xóa.
- **Read replica** giữ *toàn bộ dữ liệu*. Trả lời được mọi truy vấn, nhưng mỗi truy vấn vẫn phải chạy.

### Cache và CDN

CDN cũng là cache, đặt gần người dùng và điều khiển bằng header HTTP. CDN hợp với thứ giống nhau cho mọi người. Cache ở phía server hợp với kết quả truy vấn mà ứng dụng còn phải xử lý thêm.

### Hàng đợi và publish/subscribe

- **Hàng đợi:** mỗi tin nhắn do **một** worker xử lý. Dùng để chia việc, ví dụ 5 worker cùng gửi email.
- **Publish/subscribe:** mỗi tin nhắn tới **mọi** bên đăng ký. Dùng để báo sự kiện, ví dụ "đơn đã đặt" cho cả phần email lẫn phần thống kê.

### Retry và circuit breaker

- **Retry** tin rằng lỗi sẽ sớm hết, nên thử lại.
- **Circuit breaker** tin rằng lỗi còn kéo dài, nên ngừng gọi một thời gian.

Hai thứ đi cùng nhau. Retry mà không có giới hạn sẽ dồn thêm tải vào dịch vụ đang yếu.

### Rate limiting và backpressure

- **Rate limiting** giới hạn *từng người* theo một mức định trước.
- **Backpressure** là khi hệ thống báo mình đang đầy và nhận chậm lại, bất kể ai gửi.

### Optimistic lock và pessimistic lock

- **Pessimistic:** khóa trước rồi mới sửa. Hợp khi nhiều người tranh cùng một dòng.
- **Optimistic:** cứ sửa, lúc ghi kiểm tra có ai sửa trước chưa. Hợp khi hiếm khi đụng nhau.

### Saga và two-phase commit

| | Saga | Two-phase commit |
|---|---|---|
| Cách làm | Nhiều transaction nhỏ, lỗi thì chạy bước bù trừ | Mọi bên chuẩn bị xong mới cùng commit |
| Lúc đang chạy | Người khác thấy được trạng thái dở dang | Các bên giữ khóa chờ nhau |
| Khi một bên chết | Tiếp tục hoặc bù trừ sau | Có thể kẹt cho tới khi bên điều phối sống lại |

Nếu mọi dữ liệu nằm trong một database thì không cần cả hai. Một transaction thường là đủ.

### Latency và throughput

- **Latency:** một request mất bao lâu.
- **Throughput:** mỗi giây xong bao nhiêu request.

Gom nhiều việc thành một lô thường tăng throughput nhưng làm từng việc chờ lâu hơn.

## 3. Nên thêm thứ gì trước

Không có thứ tự đúng cho mọi hệ thống. Nhưng nếu chưa có lý do riêng, đi từ rẻ và dễ quay lại tới đắt và khó quay lại:

1. **Đo.** Chưa có số thì chưa biết phải sửa gì.
2. **Sửa truy vấn và index.** Không thêm thành phần nào, thường cho kết quả lớn nhất.
3. **Đưa file ra object storage và CDN.**
4. **Máy mạnh hơn.** Nhất là cho database.
5. **Cache** cho những thứ đọc nhiều, đổi ít.
6. **Nhiều instance** sau load balancer. Làm sớm hơn nếu cần chịu được một máy hỏng.
7. **Hàng đợi** cho việc không cần làm ngay.
8. **Read replica** khi cache rồi mà lượt đọc vẫn quá nhiều.
9. **Sharding** và **tách service** sau cùng. Cả hai rất khó gỡ ra.

```flow
client: Trình duyệt (client) @ 0,0.5
app*: Một ứng dụng (service) @ 1,0.5
db*: Một database (database) @ 2,0 | có index, sao lưu
store: Object storage (storage) @ 2,1 | ảnh, file
client -> app: HTTPS
app -> db: truy vấn
app -> store: ảnh
caption: Điểm bắt đầu hợp lý cho phần lớn sản phẩm. Mỗi thành phần thêm sau này phải trả lời được một vấn đề đã đo thấy.
```

## 4. Dấu hiệu làm quá tay

- Thêm công cụ vì công ty lớn dùng, không phải vì gặp vấn đề của họ.
- Có Kafka nhưng mỗi phút chỉ vài tin nhắn.
- Tách thành 12 service cho nhóm 3 người, và tính năng nào cũng phải sửa 4 service.
- Có cache nhưng chưa ai xem hit rate bao giờ.
- Thiết kế cho 10 triệu người dùng khi đang có 200.

Mỗi thành phần mới kéo theo việc cài đặt, giám sát, cập nhật, sao lưu, và một kiểu hỏng mới lúc nửa đêm. Trước khi thêm, thử trả lời:

1. Con số nào cho thấy đang có vấn đề?
2. Cách đơn giản hơn đã thử chưa?
3. Thành phần này chết thì hệ thống hành xử thế nào?
4. Sau này muốn gỡ ra có dễ không?

Ngược lại, có vài thứ **nên làm từ đầu** dù hệ thống còn nhỏ, vì thêm sau rất tốn: ràng buộc ở database, ứng dụng stateless, sao lưu có thử khôi phục, kiểm tra quyền sở hữu, log và số liệu cơ bản.
