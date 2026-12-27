---
title: "Ước lượng tải"
seoTitle: "Ước lượng tải trong system design: QPS, dung lượng"
description: "Tính nhẩm số request, dung lượng và băng thông để biết hệ thống cần cỡ nào, trước khi chọn công nghệ hay mua máy."
hint: "tính nhẩm trước khi chọn"
group: "foundation"
order: 1
stage: 0
---

## Vấn đề

Nhóm đang bàn hệ thống đặt vé. Người này nói phải có Kafka, người kia nói phải chia database. Không ai biết hệ thống sẽ nhận 10 hay 10.000 request mỗi giây, nên cuộc tranh luận không có điểm dừng.

Một phép tính trong năm phút có thể loại bỏ phần lớn phương án. Nếu kết quả là 70 request/giây, một máy ứng dụng và một database thường là đủ, và câu hỏi chia database có thể gác lại.

## Ý tưởng

Bắt đầu từ con số bạn biết hoặc đoán được về **người dùng**, rồi nhân dần xuống thứ máy móc phải chịu. Mục tiêu là đúng **bậc độ lớn**: biết là khoảng 100, 1.000 hay 10.000. Sai gấp rưỡi không sao, sai một trăm lần mới đổi thiết kế.

```flow
user: Người dùng (client) @ 0,0.5 | mỗi ngày
app*: Ứng dụng (service) @ 1,0.5 | request/giây
db: Database (database) @ 2,0 | dung lượng
cdn: CDN (cdn) @ 2,1 | băng thông
user -> app: số lượt xem
app -> db: số bản ghi
user.bottom -> cdn.left: ảnh và file tĩnh
caption: Cùng một số người dùng, mỗi thành phần chịu một loại tải khác nhau, nên phải tính riêng.
```

Ghi rõ mọi giả định. Khi có số thật, bạn chỉ cần thay giả định và tính lại.

Bấm qua từng bước để xem cùng một số người dùng biến thành tải của từng khối thế nào. Cách tính chi tiết nằm ở các phần sau:

```simulation
uoc-luong-tai
```

## Vài con số nên thuộc

| Con số | Giá trị | Dùng để |
|---|---|---|
| Một ngày | 86.400 giây, làm tròn 100.000 | Đổi "mỗi ngày" sang "mỗi giây" |
| 1 triệu request mỗi ngày | Khoảng 12 request/giây | Có cảm giác về độ lớn |
| 1 KB, 1 MB, 1 GB | 10³, 10⁶, 10⁹ byte | Tính dung lượng |
| 1 byte | 8 bit | Đổi MB/s sang Mbit/s |

Và vài mức độ trễ, chỉ cần nhớ khoảng nào:

| Việc | Cỡ |
|---|---|
| Đọc RAM | 100 nano giây |
| Đọc ngẫu nhiên từ SSD | 100 micro giây |
| Đi về trong cùng trung tâm dữ liệu | Dưới 1 ms |
| Đi về giữa hai châu lục | 100 ms trở lên |

Bảng này giải thích được nhiều quyết định. Đọc từ RAM nhanh hơn SSD khoảng 1.000 lần. Còn người dùng ở châu lục khác thì tối ưu câu truy vấn từ 5 ms xuống 1 ms gần như không ai nhận ra, vì mạng đã mất hơn 100 ms.

## Tính số request

Giả định cho hệ thống đặt vé:

- 200.000 người dùng mỗi ngày.
- Mỗi người mở 10 trang, mỗi trang gọi 3 API.
- Giờ cao điểm gấp 5 lần trung bình.

```text
Mỗi ngày     200.000 × 10 × 3 = 6.000.000 request
Trung bình   6.000.000 / 86.400 ≈ 70 request/giây
Cao điểm     70 × 5 = 350 request/giây
```

Con số để thiết kế là **cao điểm**, không phải trung bình. Hệ thống chịu được mức trung bình thì đúng lúc đông nhất sẽ hỏng.

### Lúc mở bán

Đặt vé có một kiểu tải riêng: mọi người tới cùng lúc. Giả định 10.000 người vào trong một phút đầu, mỗi người gọi 20 request vì liên tục tải lại sơ đồ ghế.

```text
10.000 × 20 / 60 ≈ 3.300 request/giây
```

Gần gấp 10 lần giờ cao điểm thường ngày, nhưng chỉ kéo dài vài phút. Trong đó gần như tất cả là **đọc** sơ đồ ghế. Số lượt đặt thành công nhiều nhất là 500, vì chỉ có 500 ghế.

Phép tính này chỉ ra hướng thiết kế: phần đọc cần [cache](/system-design/cache), phần ghi không cần nhanh hơn mà cần **đúng**.

## Tính số request đang xử lý cùng lúc

Có một công thức rất hữu ích, gọi là định luật Little:

```text
số request đang xử lý = request mỗi giây × thời gian xử lý một request
```

Với 3.300 request/giây, mỗi request mất 100 ms:

```text
3.300 × 0,1 = 330 request cùng lúc
```

Nếu database chậm đi và mỗi request mất 1 giây, con số này thành 3.300. Lượng người dùng không đổi, nhưng ứng dụng phải giữ số request nhiều gấp 10. Đây là lý do một chỗ chậm có thể làm sập cả hệ thống.

Công thức trên cũng tính được sức của connection pool. Pool có 10 kết nối, mỗi truy vấn giữ kết nối 20 ms:

```text
10 / 0,02 = 500 truy vấn/giây
```

## Tính dung lượng

Giả định bán 50.000 vé mỗi ngày, mỗi vé cùng index chiếm khoảng 500 byte.

```text
Mỗi ngày   50.000 × 500 byte = 25 MB
Mỗi năm    25 MB × 365 ≈ 9 GB
```

9 GB một năm là rất nhỏ. Một database bình thường giữ được nhiều năm, chưa có lý do gì để [chia dữ liệu](/system-design/sharding).

Giờ tính poster. Giả định 200 sự kiện mới mỗi ngày, mỗi sự kiện 5 ảnh, mỗi ảnh 500 KB.

```text
Mỗi ngày   200 × 5 × 500 KB = 500 MB
Mỗi năm    500 MB × 365 ≈ 180 GB
```

Ảnh nặng gấp khoảng 20 lần dữ liệu vé. Vì vậy ảnh thường để ở [object storage](/system-design/cdn-va-object-storage), database chỉ lưu đường dẫn.

Nhớ nhân thêm số bản sao và bản sao lưu. Giữ 3 bản thì 180 GB thành 540 GB.

## Tính băng thông

Mỗi phản hồi API khoảng 20 KB, lúc cao điểm 350 request/giây:

```text
350 × 20 KB = 7 MB/giây = 56 Mbit/giây
```

Ảnh: 200.000 người, mỗi người tải 10 ảnh thu nhỏ, mỗi ảnh 100 KB.

```text
Mỗi ngày     200.000 × 10 × 100 KB = 200 GB
Trung bình   200 GB / 86.400 ≈ 2,3 MB/giây
Cao điểm     2,3 × 5 ≈ 12 MB/giây, khoảng 93 Mbit/giây
```

Ảnh chiếm nhiều băng thông hơn cả API. Đây là phần nên đẩy ra CDN trước tiên.

## Đánh đổi

| Ước lượng nhanh | Đo thật |
|---|---|
| Vài phút, làm được khi chưa có dòng code nào | Phải có hệ thống chạy được và dữ liệu giống thật |
| Loại được các phương án quá lớn hoặc quá nhỏ | Biết chính xác chỗ nghẽn |
| Sai nếu giả định sai | Sai nếu kịch bản đo không giống người dùng thật |

Hai việc này bổ sung cho nhau: ước lượng để chọn hướng, rồi [đo](/system-design/do-luong) để xác nhận.

## Khi nào dùng

- Trước khi chọn database, số máy, hay quyết định có cần hàng đợi hoặc chia dữ liệu không.
- Khi ai đó đề xuất một công nghệ vì "sau này sẽ lớn". Tính xem "lớn" là bao nhiêu và khi nào tới.
- Trong buổi phỏng vấn, ngay sau khi làm rõ yêu cầu.

## Khi nào chưa cần

- Công cụ nội bộ cho vài chục người. Mọi cách đều đủ.
- Hệ thống đang chạy và có số liệu. Dùng số đo thật, đừng đoán.
- Tính tới số lẻ. 347 hay 350 request/giây không đổi quyết định nào.

## Trong thực tế

- **Tải không đều trong ngày.** Trang bán vé đông buổi tối và gần như vắng lúc nửa đêm. Hệ số 5 ở trên là giả định, nên thay bằng số của chính bạn khi có.
- **Vài thứ rất nóng.** Một đêm nhạc lớn có thể chiếm phần lớn lượt xem trong ngày. Chia đều trên giấy thì ổn, nhưng một dòng dữ liệu nóng vẫn có thể thành chỗ nghẽn.
- **Bot và tải lại trang** làm lượng request cao hơn số người thật. Lúc mở bán, [giới hạn tần suất](/system-design/rate-limiting) là phần của thiết kế, không phải thứ thêm sau.

## Tự kiểm tra

<details>
<summary>1. Một API nhận 5 triệu request mỗi ngày, cao điểm gấp 4 lần trung bình. Cao điểm là bao nhiêu request mỗi giây?</summary>

5.000.000 / 86.400 ≈ 58 request/giây. Nhân 4 được khoảng 230 request/giây.
</details>

<details>
<summary>2. Có 200 thread và 10 kết nối database, mỗi truy vấn mất 100 ms. Tối đa bao nhiêu truy vấn mỗi giây?</summary>

10 / 0,1 = 100 truy vấn/giây. Chỗ nghẽn là số kết nối, nên có thêm thread cũng không nhanh hơn.
</details>

<details>
<summary>3. Vì sao lúc mở bán, 3.300 request/giây không có nghĩa là database phải ghi 3.300 lần mỗi giây?</summary>

Gần như tất cả là lượt đọc sơ đồ ghế và lượt đặt thất bại. Cả sự kiện chỉ có 500 ghế, nên tổng số lượt đặt thành công không quá 500. Phần đọc có thể chặn bớt bằng cache.
</details>
