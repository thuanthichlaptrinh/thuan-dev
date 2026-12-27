---
title: "Message queue"
seoTitle: "Message queue là gì? RabbitMQ khác Kafka thế nào"
description: "Gửi việc vào hàng đợi rồi trả lời người dùng ngay, phần việc còn lại được xử lý sau với tốc độ hệ thống chịu được."
hint: "để việc phụ chạy sau"
group: "reliability"
order: 18
stage: 3
---

## Vấn đề

Khách bấm đặt vé. Ứng dụng ghi đơn vào database mất 50 ms, rồi tạo file PDF mất 500 ms, gọi dịch vụ gửi email mất 300 ms. Khách phải chờ 850 ms, trong khi thứ họ cần biết chỉ là đã giữ được ghế hay chưa.

Chờ lâu chưa phải điều tệ nhất. Dịch vụ email hỏng thì cả request báo lỗi, dù ghế đã bán xong. Việc phụ kéo sập việc chính.

## Ý tưởng

Tách việc phải xong ngay khỏi việc có thể làm sau. Ứng dụng ghi đơn, gửi một message "đơn 55 đã đặt" vào hàng đợi rồi trả lời khách. Một chương trình khác, gọi là **consumer** hay worker, lấy message ra và làm phần còn lại.

```flow
client: Trình duyệt (client) @ 0,0
app: Ứng dụng (service) @ 1,0 | trả lời ngay
db: Database (database) @ 2,0
mq*: Hàng đợi (queue) @ 1,1 | giữ việc chưa làm
worker: Worker (worker) @ 2,1
mail: Dịch vụ email (external) @ 2,2
client -> app: đặt vé
app -> db: ghi đơn
app --> mq
mq --> worker: lấy việc
worker -> mail
caption: Khách chỉ chờ bước ghi đơn. Dịch vụ email chậm hay hỏng thì message nằm lại trong hàng đợi, đơn không bị ảnh hưởng.
```

Bên gửi gọi là **producer**. Phần mềm giữ message gọi là **broker**, ví dụ RabbitMQ hoặc Kafka.

Bấm từng bước để xem hàng đợi cứu được gì, và nó sinh ra chuyện mới nào phải lo:

```simulation
message-queue
```

## San phẳng tải

Hàng đợi còn làm một việc khác: hấp thụ những lúc tải dồn dập.

Giả sử 500 đơn được đặt trong 10 giây đầu mở bán, tức 50 đơn mỗi giây. Một worker mất 300 ms cho mỗi email, nên gửi được khoảng 3,3 email mỗi giây. Năm worker gửi được khoảng 16,7 email mỗi giây và cần chừng 30 giây để gửi hết 500 email. Email tới trễ nửa phút không ai phàn nàn, và dịch vụ email không phải nhận 50 lời gọi mỗi giây.

Điều kiện là đợt cao điểm phải kết thúc. Nếu message **luôn** vào nhanh hơn ra thì hàng đợi chỉ dài thêm. Vì vậy, chỉ số cần theo dõi nhất là tuổi của message cũ nhất: nó cho biết người dùng đang phải chờ bao lâu.

## Message có thể tới hai lần

Worker lấy message, làm xong, rồi báo lại cho broker bằng một **ack**. Broker chỉ coi là xong khi nhận được ack.

```sequence
mq: Hàng đợi
worker: Worker
mail: Dịch vụ email
mq -> worker: đơn 55 đã đặt
worker -> mail: gửi vé cho đơn 55
mail --> worker: đã gửi
warn worker: Worker chết trước khi kịp ack
mq -> worker: đơn 55 đã đặt (giao lại)
worker -> mail: gửi vé cho đơn 55
worker --> mq: ack
caption: Broker không biết việc đã làm xong hay chưa, nên giao lại. Khách nhận hai email.
```

Có hai lựa chọn, và cả hai đều có giá:

| Cách | Ack lúc nào | Khi worker chết giữa chừng |
|---|---|---|
| At-most-once | Trước khi xử lý | Mất message |
| At-least-once | Sau khi xử lý | Có thể xử lý hai lần |

Hầu hết hệ thống chọn **at-least-once** rồi làm cho consumer chịu được việc nhận trùng, vì trùng thì phát hiện được còn mất thì không. Cách đơn giản là ghi lại mã message đã xử lý, trong cùng transaction với kết quả:

```sql
BEGIN;
INSERT INTO processed_messages (message_id) VALUES ('evt-901')
ON CONFLICT DO NOTHING;
-- 0 dòng được thêm: đã xử lý rồi, bỏ qua phần dưới
UPDATE event_stats SET sold = sold + 1 WHERE event_id = 42;
COMMIT;
```

Cách này đủ khi kết quả nằm trong cùng database. Gửi email thì không nằm trong transaction nào, nên vẫn có thể trùng, chỉ giảm bớt được. Xem thêm [Idempotency và retry](/system-design/idempotency-va-retry).

## Thứ tự

Một hàng đợi với nhiều worker không giữ được thứ tự xử lý. "Đặt đơn 55" và "hủy đơn 55" có thể rơi vào hai worker, và lệnh hủy chạy trước.

Cách thường dùng là chỉ giữ thứ tự trong phạm vi cần thiết. Mỗi message mang một key, ví dụ mã đơn. Các message cùng key vào cùng một **partition**, và mỗi partition được đọc lần lượt. Đơn 55 đúng thứ tự, còn đơn 55 với đơn 56 thì không cần.

## Queue và log

Hai kiểu broker trông giống nhau nhưng hoạt động khác hẳn:

| | Queue (RabbitMQ, Amazon SQS) | Log (Kafka) |
|---|---|---|
| Sau khi xử lý | Message bị xóa | Message vẫn nằm đó tới khi hết hạn lưu |
| Ai nhớ đã đọc tới đâu | Broker, theo từng message | Mỗi nhóm consumer giữ một vị trí (offset) trên từng partition |
| Đọc lại từ đầu | Không | Được, dời offset về trước |
| Nhiều nơi cùng nhận | Mỗi nơi cần một hàng đợi riêng | Mỗi nơi là một nhóm riêng, cùng đọc một log |
| Hợp với | Chia việc cho worker | Dòng sự kiện nhiều hệ thống cùng dùng |

Với Kafka, các consumer trong cùng một **consumer group** chia nhau các partition, mỗi partition chỉ do một consumer trong nhóm đọc. Có 6 partition thì consumer thứ 7 của nhóm đó ngồi không. Nhóm "gửi email" và nhóm "thống kê" thì độc lập, nhóm nào cũng nhận đủ mọi message.

## Message hỏng

Một message có dữ liệu sai làm worker lỗi. Nó được giao lại, lại lỗi, và cứ thế lặp mãi.

Hãy giới hạn số lần thử. Quá số đó thì chuyển message sang **dead letter queue**, một hàng đợi riêng để người xem lại. Hai điều hay bị quên: phải có cảnh báo khi hàng đợi này có message, và phải có cách đưa message trở lại sau khi sửa lỗi.

Với log có thứ tự, một message hỏng còn chặn mọi message phía sau trong cùng partition, nên càng cần quyết định sớm: bỏ sang một bên hay dừng lại chờ sửa.

## Đánh đổi

| Được | Mất |
|---|---|
| Trả lời người dùng nhanh hơn | Kết quả chưa có ngay, giao diện phải nói rõ "đang xử lý" |
| Bên nhận hỏng, bên gửi vẫn chạy | Thêm một hệ thống phải vận hành, và nó hỏng thì ảnh hưởng nhiều nơi |
| Chịu được tải dồn dập | Phải xử lý trùng, sai thứ tự, message hỏng |
| Thêm nơi nhận mà không sửa nơi gửi | Khó lần theo một yêu cầu đi qua nhiều chỗ |

Dòng cuối ở cột "Được" chính là ý tưởng của [Observer](/design-pattern/observer), đặt ở quy mô nhiều chương trình.

## Khi nào dùng

- Việc chậm mà người dùng không cần kết quả ngay: gửi email, tạo file, xử lý ảnh.
- Tải lên xuống thất thường và phần xử lý không theo kịp lúc cao điểm.
- Một sự kiện có nhiều hệ thống quan tâm.

## Khi nào chưa cần

- Người dùng cần câu trả lời ngay, như ghế còn hay hết. Gọi trực tiếp đơn giản hơn.
- Ít việc nền. Một bảng `jobs` trong database và một worker đọc bằng `FOR UPDATE SKIP LOCKED` thường đủ, lại chung transaction với dữ liệu.
- Muốn dùng hàng đợi để che một truy vấn chậm. Hãy sửa truy vấn trước.

Khi dùng broker riêng, ghi database và gửi message là hai việc tách rời, có thể xong việc này mà hỏng việc kia. Bài [Outbox và saga](/system-design/outbox-va-saga) nói về cách xử lý.

## Trong thực tế

- **Amazon SQS** loại standard có thể giao trùng và không cam kết thứ tự. Loại FIFO giữ thứ tự trong từng nhóm message.
- **RabbitMQ** chuyển message bị từ chối hoặc hết hạn sang nơi khác qua dead letter exchange.
- **Kafka** có tùy chọn xử lý "exactly-once", nhưng chỉ bao phần đọc và ghi trong Kafka. Gọi API hay gửi email ra ngoài thì vẫn có thể trùng.

## Tự kiểm tra

<details>
<summary>1. Vì sao worker nên ack sau khi xử lý xong, dù có thể bị trùng?</summary>

Ack trước mà worker chết giữa chừng thì message mất hẳn, không ai biết. Ack sau thì tệ nhất là làm lại, và việc làm lại có thể phát hiện bằng mã message.
</details>

<details>
<summary>2. Topic có 4 partition, nhóm "gửi email" đang chạy 4 consumer và bị chậm. Thêm 2 consumer có nhanh hơn không?</summary>

Không. Mỗi partition chỉ do một consumer trong nhóm đọc, nên 2 consumer mới không có việc. Phải tăng số partition, hoặc làm cho mỗi message xử lý nhanh hơn.
</details>

<details>
<summary>3. Hàng đợi lúc nào cũng có 10.000 message. Có đáng lo không?</summary>

Chưa biết, phải xem tuổi của message cũ nhất. Nếu mỗi giây xử lý 5.000 message thì đó chỉ là 2 giây chờ. Nếu mỗi giây xử lý 10 message thì là khoảng 17 phút.
</details>
