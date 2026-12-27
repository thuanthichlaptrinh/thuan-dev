---
title: "System design là gì"
seoTitle: "System design là gì? Nhập môn cho lập trình viên"
description: "System design là cách sắp xếp các thành phần để hệ thống vẫn đúng và đủ nhanh khi nhiều người dùng, nhiều dữ liệu, và có thứ bị hỏng."
hint: "bức tranh chung và các từ khóa"
group: "foundation"
order: 0
stage: 0
---

## Vấn đề

Bạn viết xong chức năng đặt vé. Chạy thử trên máy mình: chọn ghế, bấm đặt, có vé. Đúng hết.

Rồi tới giờ mở bán một đêm nhạc, 10.000 người cùng giành 500 ghế. Lúc này xuất hiện những câu hỏi mà bản chạy thử không trả lời được:

- Hai người bấm cùng một ghế trong cùng một khoảnh khắc thì ai được?
- Database chậm đi thì những người chỉ vào xem có bị treo theo không?
- Máy chủ khởi động lại giữa chừng thì đơn đang xử lý dở ra sao?

Viết code trả lời câu hỏi "làm sao cho tính năng chạy đúng". System design trả lời thêm: làm sao nó **vẫn** chạy đúng và đủ nhanh khi có nhiều người dùng, nhiều dữ liệu, và có thứ bị hỏng.

## Bắt đầu từ hệ thống nhỏ nhất

Hầu hết ứng dụng web khởi đầu như thế này:

```flow
client: Trình duyệt (client) @ 0,0
app*: Ứng dụng (service) @ 1,0 | luật nghiệp vụ
db: Database (database) @ 2,0 | dữ liệu gốc
client -> app: HTTP
app -> db: SQL
caption: Một ứng dụng và một database là đủ cho rất nhiều sản phẩm thật.
```

Đừng xem thường sơ đồ này. Nó dễ hiểu, dễ sửa lỗi, và dữ liệu nằm một chỗ nên dễ giữ cho đúng. Mọi thành phần thêm vào sau đó đều phải trả lời được câu hỏi: nó giải quyết vấn đề nào mà sơ đồ trên không giải quyết được?

## Hệ thống lớn dần thế nào

Mỗi lần thêm một thành phần là để gỡ một điểm nghẽn cụ thể.

```flow
client: Trình duyệt (client) @ 0,1
lb: Load balancer (balancer) @ 1,1
app: Ứng dụng (service) @ 2,1 | nhiều bản
cache: Cache (cache) @ 3,0
db: Database (database) @ 3,1
queue: Hàng đợi (queue) @ 2,2
worker: Worker (worker) @ 3,2 | gửi email
client -> lb
lb -> app
app -> cache: đọc
app -> db: ghi
app --> queue
queue --> worker
caption: Vẫn là ứng dụng và database ở giữa, các ô còn lại được thêm dần khi có lý do.
```

| Triệu chứng | Thành phần thường được thêm |
|---|---|
| Một máy ứng dụng không chịu nổi, hoặc chết là cả trang chết | Nhiều bản ứng dụng sau một [load balancer](/system-design/load-balancer) |
| Database bận trả lời đi trả lời lại cùng một câu hỏi | [Cache](/system-design/cache) |
| Người dùng phải chờ những việc không cần xong ngay, như gửi email | [Message queue](/system-design/message-queue) |
| Một database không đủ sức cho lượt đọc | [Replication](/system-design/replication) |
| Dữ liệu hoặc lượt ghi vượt quá sức một máy | [Sharding](/system-design/sharding) |

Thứ tự này không cố định. Hệ thống của bạn nghẽn ở đâu thì gỡ ở đó, và muốn biết nghẽn ở đâu thì phải [đo](/system-design/do-luong).

Bấm qua từng bước để xem mỗi khối được thêm vào vì lý do gì, và phải trả giá ra sao:

```simulation
system-design-la-gi
```

## Các từ sẽ gặp liên tục

| Từ | Nghĩa | Ví dụ |
|---|---|---|
| Latency | Thời gian xử lý một request | Xem sự kiện mất 50 ms |
| Throughput | Lượng việc làm được trong một đơn vị thời gian, thường tính bằng request mỗi giây (QPS, RPS) | 100 request/giây |
| p95 | 95% request nhanh hơn hoặc bằng con số này | p95 = 200 ms: cứ 100 request có khoảng 5 request chậm hơn 200 ms |
| Availability | Tỉ lệ thời gian hệ thống dùng được | 99,9% là được phép hỏng khoảng 43 phút trong một tháng 30 ngày |
| Consistency | Mọi nơi nhìn thấy dữ liệu khớp nhau đến mức nào | Ghế đã bán thì không nơi nào còn hiện là trống |
| Bottleneck | Chỗ nghẽn, quyết định tốc độ của cả hệ thống | Database quá tải trong khi ứng dụng còn rảnh |
| Scale dọc | Dùng máy mạnh hơn | Tăng RAM, CPU |
| Scale ngang | Dùng thêm máy | Chạy 3 bản ứng dụng |

### Vì sao dùng p95 thay vì trung bình

Giả sử 99 request mất 10 ms và 1 request mất 5 giây. Trung bình là (99 × 10 + 5.000) / 100, khoảng 60 ms. Con số này trông ổn, nhưng không ai thật sự gặp nó: phần lớn chờ 10 ms, còn một người chờ 5 giây. Percentile cho thấy những người bị chậm, trung bình thì giấu họ đi.

Ngay trong ví dụ này, p95 vẫn là 10 ms. Muốn thấy 1% xấu nhất, bạn phải nhìn p99 trở lên.

## Yêu cầu quyết định thiết kế

Có hai loại yêu cầu:

- **Chức năng:** hệ thống làm được gì. Xem sự kiện, đặt ghế, hủy đơn.
- **Phi chức năng:** làm tốt tới mức nào. Bao nhiêu người cùng lúc, chậm nhất bao lâu, được phép mất dữ liệu không.

Cùng một chức năng, yêu cầu phi chức năng khác nhau sẽ ra thiết kế khác nhau. Trong hệ thống đặt vé:

| Phần | Cần nhất | Chấp nhận được |
|---|---|---|
| Trang danh sách sự kiện | Nhanh, luôn mở được | Hiện thông tin cũ vài phút |
| Bấm đặt ghế | Không bao giờ bán một ghế cho hai người | Chậm hơn, đôi khi báo "ghế vừa có người đặt" |
| Email xác nhận | Cuối cùng phải tới | Tới muộn một phút |

Vì vậy một hệ thống thường không có một câu trả lời chung. Mỗi phần chọn cách riêng theo thứ nó cần nhất.

## Đánh đổi

Không có thiết kế đúng cho mọi trường hợp. Thêm thứ gì cũng có cái giá.

| Làm gì | Được | Mất |
|---|---|---|
| Thêm cache | Đọc nhanh | Có thể đọc dữ liệu cũ |
| Thêm index | Truy vấn nhanh | Ghi chậm hơn, tốn dung lượng |
| Khóa dữ liệu | Không sai khi nhiều người cùng ghi | Người khác phải chờ |
| Thêm máy | Chịu tải cao hơn | Phức tạp, khó giữ dữ liệu khớp nhau |
| Tách thành nhiều service | Các nhóm làm việc độc lập | Lời gọi trong máy thành lời gọi qua mạng, có thể chậm và lỗi |

Câu trả lời tốt có dạng: "tôi chọn A vì yêu cầu là X, và chấp nhận mất Y". Nói được phần sau mới là hiểu lựa chọn của mình.

## Khi nào dùng

- Trước khi viết một tính năng có nhiều người dùng cùng lúc, có tiền, hoặc có dữ liệu không được phép sai.
- Khi hệ thống đang chạy bắt đầu chậm hoặc hay hỏng, và bạn cần quyết định gỡ chỗ nào trước.
- Khi phỏng vấn. Người hỏi muốn nghe cách bạn cân nhắc, không chấm theo một đáp án có sẵn. Xem [cách làm một bài thiết kế](/system-design/cach-lam-bai-thiet-ke).

## Khi nào chưa cần

- Sản phẩm mới, chưa có người dùng. Một ứng dụng và một database giúp bạn ra mắt và sửa nhanh hơn.
- Vấn đề nằm trong code: truy vấn thiếu index, vòng lặp gọi database hàng trăm lần. Thêm máy lúc này chỉ che lỗi đi và tốn tiền.
- Bạn chưa đo. Chưa biết nghẽn ở đâu thì thêm gì cũng là đoán.

## Trong thực tế

- **Stack Overflow** nhiều năm phục vụ lượng truy cập rất lớn chỉ với một ứng dụng monolith và số máy chủ ít. Họ có cache và database được tối ưu kỹ, không có hàng trăm service.
- **Hệ thống bán vé lớn** thường cho người mua vào phòng chờ ảo trước khi chọn ghế, để lượng người tới được phần đặt vé luôn nằm trong mức chịu được. Xem [thiết kế hệ thống đặt vé](/system-design/dat-ve).
- **Dịch vụ có sẵn trên cloud** như database, hàng đợi hay kho ảnh giảm công vận hành. Bạn vẫn phải tự chọn đúng loại và hiểu nó bảo đảm được gì.

## Tự kiểm tra

<details>
<summary>1. Latency thấp có đồng nghĩa với throughput cao không?</summary>

Không. Một ứng dụng trả lời mỗi request trong 10 ms nhưng mỗi lúc chỉ làm được một việc thì tối đa 100 request/giây. Ứng dụng khác mất 100 ms mỗi request nhưng làm được 200 việc cùng lúc thì tới 2.000 request/giây.
</details>

<details>
<summary>2. Trong hệ thống đặt vé, chỗ nào được phép hiện dữ liệu hơi cũ, chỗ nào không?</summary>

Danh sách sự kiện, mô tả, poster và cả sơ đồ ghế lúc đang xem đều có thể cũ vài giây tới vài phút. Lúc bấm đặt thì phải kiểm tra trên dữ liệu gốc, vì đây là lúc quyết định ghế thuộc về ai.
</details>

<details>
<summary>3. Vì sao không nên thêm cache, hàng đợi và tách service ngay từ đầu?</summary>

Mỗi thứ thêm vào là một thứ có thể hỏng, phải theo dõi và phải hiểu khi tìm lỗi. Khi chưa có vấn đề nó giải quyết, bạn chỉ nhận về phần giá mà không nhận được phần lợi.
</details>
