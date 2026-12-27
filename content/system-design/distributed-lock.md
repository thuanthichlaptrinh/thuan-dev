---
title: "Distributed lock"
seoTitle: "Distributed lock với Redis: dùng sao cho đúng"
description: "Bảo đảm trong nhiều máy chỉ một máy làm một việc tại một thời điểm, và vì sao chiếc khóa đó không chắc chắn như ta tưởng."
hint: "một máy làm, máy khác chờ"
group: "reliability"
order: 22
stage: 3
---

## Vấn đề

Mỗi tối có một tác vụ gửi báo cáo doanh thu cho ban tổ chức. Khi chạy một máy, mọi thứ ổn. Khi chạy ba máy sau load balancer, đúng 23 giờ cả ba cùng chạy và ban tổ chức nhận ba email.

Khóa trong ngôn ngữ lập trình, như `synchronized` hay `Lock`, chỉ có tác dụng bên trong một process. Ba máy là ba process, mỗi bên có khóa của riêng mình.

## Ý tưởng

Đặt khóa ở một nơi cả ba máy cùng nhìn thấy, ví dụ Redis hoặc database. Ai tạo được khóa trước thì làm, các máy khác thôi.

Khóa phải **tự hết hạn**. Nếu không, máy đang giữ khóa mà chết thì không ai mở được nữa.

Bấm qua từng bước để xem khóa giúp được gì, và nó hỏng ở đâu:

```simulation
distributed-lock
```

## Khóa với Redis

```bash
SET lock:report:2026-12-27 7f3a9c NX PX 30000
```

- `NX`: chỉ tạo khi chưa có. Hai máy cùng gọi thì đúng một máy nhận `OK`.
- `PX 30000`: tự xóa sau 30 giây.
- `7f3a9c`: mã ngẫu nhiên của lần giữ khóa này.

Mã ngẫu nhiên dùng khi trả khóa. Nếu chỉ gọi `DEL`, máy A xong việc trễ có thể xóa nhầm khóa mà máy B vừa lấy. Phải kiểm tra rồi mới xóa, trong một thao tác không chia cắt được. Redis chạy cả đoạn Lua như một lệnh:

```lua
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
```

## Khóa có thể mất khi bạn không biết

Đây là phần quan trọng nhất của bài. Hết hạn giúp hệ thống không kẹt, nhưng cũng mở ra một lỗi khó thấy:

```sequence
a: Máy A
redis: Redis
b: Máy B
db: Kho dữ liệu
a -> redis: lấy khóa, hạn 30 giây
redis --> a: được
warn a: A bị dừng 40 giây
note redis: Khóa hết hạn
b -> redis: lấy khóa
redis --> b: được
b -> db: ghi
a -> db: ghi đè lên kết quả của B
caption: A tỉnh lại và vẫn tin mình đang giữ khóa. Hai máy cùng ghi, đúng điều khóa sinh ra để ngăn.
```

Một chương trình có thể dừng lâu vì bộ dọn rác, vì máy ảo bị tạm dừng, vì đĩa hay mạng nghẽn. Kiểm tra lại khóa ngay trước khi ghi cũng không đủ, vì nó có thể dừng đúng giữa lúc kiểm tra và lúc ghi.

Tự gia hạn khóa trong lúc làm giúp giảm rủi ro với việc chạy lâu, nhưng cả chương trình bị dừng thì phần gia hạn cũng dừng theo.

### Fencing token

Cách chắc chắn là để **nơi nhận ghi** từ chối người đến muộn. Mỗi lần cấp khóa kèm một số tăng dần. Nơi lưu dữ liệu nhớ số lớn nhất đã thấy và không nhận số nhỏ hơn:

```sql
UPDATE daily_reports
SET content = '...', fence = 34
WHERE report_date = '2026-12-27' AND fence <= 34;
-- 0 dòng: đã có người giữ khóa mới hơn, dừng lại
```

A giữ số 33, B giữ số 34. B ghi trước, `fence` thành 34. A tỉnh lại, ghi với số 33 và bị từ chối.

Nơi cấp khóa phải bảo đảm số luôn tăng, kể cả khi nó gặp sự cố. ZooKeeper và etcd có sẵn con số như vậy. Redis thì không cấp kèm.

Fencing chỉ dùng được khi nơi nhận biết kiểm tra. Dịch vụ email không biết, nên với việc gửi email, bạn phải chấp nhận khả năng hiếm hoi là gửi trùng.

## Hai mục đích khác nhau của khóa

| | Để đỡ tốn công | Để không sai dữ liệu |
|---|---|---|
| Ví dụ | Chỉ một máy tính lại cache | Chỉ một người được bán ghế |
| Khóa lỡ hỏng thì | Làm thừa một lần | Bán trùng, mất tiền |
| Dùng | Redis với `SET NX PX` là đủ | Ràng buộc ở database, hoặc khóa kèm fencing token |

Hãy trả lời câu hỏi này trước khi chọn công cụ: nếu hai máy cùng tin mình đang giữ khóa thì chuyện gì xảy ra?

## Thường database là đủ

Nhiều người nghĩ tới distributed lock khi cần chống bán trùng ghế. Nhưng dữ liệu cần bảo vệ nằm trong database, và database đã biết cách bảo vệ nó:

```sql
UPDATE seats SET status = 'SOLD'
WHERE id = 10 AND status = 'AVAILABLE';
-- 1 dòng: mua được. 0 dòng: đã có người mua
```

Câu lệnh này đúng dù chạy từ bao nhiêu máy, không có hạn, không phụ thuộc đồng hồ. Thêm Redis lock phía trước có thể bớt tranh chấp, nhưng tính đúng đắn vẫn phải nằm ở câu lệnh trên. Xem [Transaction và lock](/system-design/transaction-va-lock).

Với việc chạy định kỳ, PostgreSQL có sẵn advisory lock, một chiếc khóa gắn với con số bạn tự chọn:

```sql
BEGIN;
SELECT pg_try_advisory_xact_lock(2301);  -- true: được chạy
-- làm việc
COMMIT;                                  -- tự mở khóa
```

Kết nối bị đứt thì transaction kết thúc và khóa tự mở, không phải đoán thời gian hết hạn. Đổi lại, transaction phải mở suốt lúc làm việc, nên chỉ hợp với việc ngắn.

## Đánh đổi

| Được | Mất |
|---|---|
| Nhiều máy phối hợp được với nhau | Nơi giữ khóa hỏng thì mọi việc cần khóa đều dừng |
| Tránh làm thừa việc nặng | Phải chọn thời hạn: ngắn thì mất khóa giữa chừng, dài thì kẹt lâu khi máy chết |
| | Dễ tạo cảm giác an toàn không có thật |

## Khi nào dùng

- Tác vụ định kỳ chỉ nên chạy ở một máy.
- Tính lại một kết quả nặng, làm trùng thì phí nhưng không sai.
- Điều khiển thứ nằm ngoài database, và nơi đó kiểm tra được fencing token.

## Khi nào chưa cần

- Dữ liệu cần bảo vệ nằm trong một database: dùng ràng buộc, ghi có điều kiện hoặc `SELECT ... FOR UPDATE`.
- Có thể làm cho việc đó chạy hai lần vẫn đúng. [Idempotency](/system-design/idempotency-va-retry) bền hơn khóa.
- Có thể chia việc để không ai giành ai, ví dụ mỗi máy lo một nhóm sự kiện, hoặc dùng [message queue](/system-design/message-queue) để mỗi việc chỉ giao cho một worker.

## Trong thực tế

- **Redis** sao chép dữ liệu sang bản phụ một cách bất đồng bộ. Máy chính chết ngay sau khi cấp khóa thì bản phụ lên thay có thể không biết khóa đó, và cấp thêm lần nữa.
- **Redlock** là thuật toán lấy khóa trên nhiều Redis độc lập. Nó gây nhiều tranh luận vì dựa vào giả định về đồng hồ và thời gian. Cần đúng tuyệt đối thì vẫn phải có fencing token.
- **Kubernetes** dùng một object `Lease` để chọn ra một bản chạy chính trong nhiều bản của các thành phần điều khiển.

## Tự kiểm tra

<details>
<summary>1. Vì sao khi trả khóa phải kiểm tra mã trước khi xóa?</summary>

Khóa của bạn có thể đã hết hạn và người khác đang giữ khóa mới. Xóa mà không kiểm tra là mở khóa của người khác.
</details>

<details>
<summary>2. Đặt hạn khóa 10 phút cho một việc mất 5 giây thì có an toàn không?</summary>

An toàn hơn nhưng không tuyệt đối, vì chương trình vẫn có thể dừng lâu hơn 10 phút. Cái giá là khi máy giữ khóa chết, không ai làm được việc đó trong tối đa 10 phút.
</details>

<details>
<summary>3. Chống bán trùng ghế bằng Redis lock, có bỏ được kiểm tra ở database không?</summary>

Không. Khóa có thể mất giữa chừng hoặc khi Redis đổi máy chính. Điều kiện `status = 'AVAILABLE'` hoặc ràng buộc duy nhất ở database mới là chốt chặn thật.
</details>
