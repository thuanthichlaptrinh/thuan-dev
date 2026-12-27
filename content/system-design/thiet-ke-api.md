---
title: "Thiết kế API"
seoTitle: "Thiết kế REST API: đường dẫn, mã lỗi, phân trang"
description: "Cách đặt đường dẫn, trả mã lỗi, phân trang và thay đổi API sao cho phía gọi dễ dùng và không bị hỏng khi bạn sửa."
hint: "hợp đồng với phía gọi"
group: "foundation"
order: 3
stage: 0
---

## Vấn đề

API đặt vé phiên bản đầu trông thế này:

```http
POST /api/doBooking HTTP/1.1

HTTP/1.1 200 OK
{"success": false, "msg": "Loi roi"}
```

App mobile không phân biệt được "ghế đã bán" với "máy chủ hỏng", vì cả hai đều là `200`. Hệ thống giám sát báo mọi thứ bình thường, cũng vì `200`. Rồi bạn đổi tên trường `msg` thành `message`, và những người chưa cập nhật app thấy màn hình trắng.

Code bên trong sửa lúc nào cũng được. API thì khác: người khác đã viết code dựa vào nó, và bạn không điều khiển được khi nào họ cập nhật.

## Ý tưởng

Coi API là một **hợp đồng**. Phía gọi phải đoán được cách dùng, hiểu được lỗi, và không bị hỏng khi bạn thêm tính năng. REST giúp phần đoán được, vì nó dùng lại những quy ước của HTTP mà ai cũng biết.

Bấm qua từng bước để xem một API dễ vỡ được sửa dần ra sao:

```simulation
thiet-ke-api
```

## Đường dẫn là danh từ, method là động từ

Hệ thống gồm các **tài nguyên**: sự kiện, ghế, đơn. Thao tác thể hiện bằng method.

| Việc | Nên | Tránh |
|---|---|---|
| Danh sách sự kiện | `GET /api/events` | `GET /api/getEvents` |
| Một sự kiện | `GET /api/events/42` | `GET /api/event?id=42` |
| Ghế của sự kiện | `GET /api/events/42/seats` | `GET /api/seatsByEvent/42` |
| Đặt vé | `POST /api/bookings` | `POST /api/createBooking` |
| Hủy đơn | `DELETE /api/bookings/55` | `GET /api/cancelBooking?id=55` |

Dòng cuối không chỉ là chuyện đẹp. `GET` được coi là an toàn, nên trình duyệt có thể tải trước và bot có thể tự bấm vào. Để thao tác hủy ở `GET` là có ngày đơn bị hủy mà không ai bấm.

Có những việc không khớp gọn vào khuôn này, ví dụ mở bán một sự kiện. `POST /api/events/42/publish` vẫn ổn. Rõ ràng quan trọng hơn đúng khuôn.

## Lỗi phải nói được chuyện gì đã xảy ra

Trước hết là đúng mã trạng thái:

| Mã | Khi nào |
|---|---|
| 400 | Dữ liệu gửi lên sai định dạng, thiếu trường |
| 401 | Chưa đăng nhập, token hết hạn |
| 403 | Đã đăng nhập nhưng không đủ quyền |
| 404 | Không có tài nguyên này |
| 409 | Yêu cầu hợp lệ nhưng xung đột với trạng thái hiện tại, như ghế vừa bị người khác đặt |
| 429 | Gửi quá nhanh |
| 500 | Lỗi của máy chủ |

Sau đó là nội dung có cùng một dạng ở mọi API. RFC 9457 định nghĩa sẵn một dạng như vậy:

```http
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "type": "https://ve.example/errors/seat-taken",
  "title": "Ghế đã có người đặt",
  "status": 409,
  "detail": "Ghế A10 vừa được đặt. Hãy chọn ghế khác.",
  "seatIds": [10]
}
```

`type` dành cho máy: app dựa vào đây để quyết định làm gì. `title` và `detail` dành cho người đọc. Đừng để phía gọi phải so sánh câu chữ, vì câu chữ sẽ có lúc được sửa.

Với lỗi 500, đừng trả stack trace hay câu SQL ra ngoài. Trả một mã tra cứu, còn chi tiết ghi vào log.

## Không trả thẳng dòng trong database

Trả nguyên bản ghi `users` là lộ luôn `password_hash`. Hãy định nghĩa riêng cấu trúc trả về (DTO), chỉ gồm những trường phía gọi cần. Cách này còn giúp bạn đổi tên cột trong database mà API không đổi theo.

Chiều ngược lại cũng vậy: chỉ nhận những trường được phép. Nếu gán thẳng mọi thứ trong body vào bản ghi, người dùng có thể gửi kèm `"role": "ADMIN"`.

## Phân trang

Bảng sự kiện có 100.000 dòng thì không thể trả hết một lần. Có hai cách chia.

**Offset** đếm từ đầu:

```sql
-- GET /api/events?page=3&size=20
SELECT id, name, starts_at FROM events
ORDER BY starts_at DESC, id DESC
LIMIT 20 OFFSET 40;
```

**Keyset** (còn gọi là cursor) nhớ dòng cuối của trang trước:

```sql
-- GET /api/events?size=20&after=<dòng cuối của trang trước>
SELECT id, name, starts_at FROM events
WHERE (starts_at, id) < ('2026-12-24 20:00+07', 981)
ORDER BY starts_at DESC, id DESC
LIMIT 20;
```

Offset có hai nhược điểm. Một là càng về sau càng chậm: `OFFSET 100000` vẫn phải đi qua 100.000 dòng rồi bỏ đi. Hai là dữ liệu mới chen vào làm trang bị lệch:

```sequence
c: Trình duyệt
api: API
db: Database
c -> api: trang 1, mỗi trang 2 dòng
api --> c: sự kiện 5, 4
note api,db: Có người tạo sự kiện 6
c -> api: trang 2
api -> db: bỏ qua 2 dòng đầu
db --> api: sự kiện 4, 3
api --> c: sự kiện 4, 3
warn c,api: Sự kiện 4 hiện hai lần
caption: Offset đếm theo vị trí, nên có dòng mới chen vào đầu là các trang sau bị lệch.
```

| | Offset | Keyset |
|---|---|---|
| Nhảy tới trang bất kỳ | Được | Không |
| Tốc độ ở trang sâu | Chậm dần | Ổn định, nếu có index đúng thứ tự sắp xếp |
| Dữ liệu mới chen vào | Lặp hoặc sót dòng | Không bị |
| Hợp với | Trang quản trị, dữ liệu nhỏ | Cuộn vô hạn, app mobile, dữ liệu lớn |

Dù chọn cách nào, luôn **đặt mức tối đa** cho `size`. Không có mức này, một request `size=1000000` đủ làm máy chủ hết bộ nhớ.

## Thay đổi mà không làm hỏng phía gọi

| Thay đổi | An toàn không |
|---|---|
| Thêm trường mới vào phản hồi | Có, nếu phía gọi bỏ qua trường lạ |
| Thêm tham số không bắt buộc | Có |
| Đổi tên hoặc bỏ một trường | Không |
| Đổi kiểu dữ liệu, ví dụ số thành chuỗi | Không |
| Thêm tham số bắt buộc | Không |

Muốn đổi tên trường mà không làm hỏng ai: trả cả tên cũ và tên mới, chờ mọi phía chuyển xong rồi mới bỏ tên cũ. Khi thay đổi quá lớn, tạo phiên bản mới như `/api/v2/bookings` và chạy song song một thời gian. Mỗi phiên bản là một thứ phải nuôi, nên hãy để đây là cách cuối cùng.

## Đánh đổi

REST không phải lựa chọn duy nhất:

| Kiểu | Được | Mất |
|---|---|---|
| REST | Ai cũng biết, cache được bằng HTTP, gọi thử bằng `curl` | Màn hình phức tạp phải gọi nhiều API |
| GraphQL | Phía gọi tự chọn trường, một lần lấy đủ | Khó cache hơn, một truy vấn lồng sâu có thể rất nặng |
| gRPC | Nhỏ gọn, có kiểu dữ liệu rõ ràng, hợp giữa các service | Trình duyệt không gọi thẳng được, khó xem bằng mắt |

## Khi nào dùng

- REST là lựa chọn mặc định hợp lý cho API công khai và cho web, mobile.
- Dạng lỗi thống nhất và mức tối đa cho `size` nên có ngay từ API đầu tiên, vì thêm sau rất khó.

## Khi nào chưa cần

- Phiên bản `v2` khi chưa có ai ngoài nhóm bạn dùng API.
- Keyset cho bảng vài nghìn dòng. Offset đơn giản hơn và không ai nhận ra khác biệt.
- GraphQL khi chỉ có một màn hình và một API phục vụ đúng màn hình đó.

## Trong thực tế

- **Stripe** phân trang danh sách bằng `starting_after`, tức là keyset, và nhận header `Idempotency-Key` để gửi lại request tạo thanh toán một cách an toàn.
- **GitHub** trả link tới trang kế tiếp trong header `Link`, phía gọi chỉ việc đi theo.
- **OpenAPI** là định dạng mô tả API bằng một file. Từ đó sinh được trang tài liệu và code gọi API cho nhiều ngôn ngữ.

## Tự kiểm tra

<details>
<summary>1. Người dùng đặt một ghế vừa bị người khác mua. Nên trả mã nào, vì sao không phải 400?</summary>

409. Yêu cầu gửi lên hoàn toàn đúng, chỉ là không còn hợp với trạng thái hiện tại của ghế. 400 dành cho yêu cầu sai ngay từ dạng dữ liệu.
</details>

<details>
<summary>2. Vì sao câu truy vấn keyset sắp xếp theo cả `starts_at` và `id`?</summary>

Nhiều sự kiện có thể bắt đầu cùng lúc. Chỉ dùng `starts_at` thì không biết đã dừng ở dòng nào trong nhóm đó, dễ bỏ sót hoặc lặp. Thêm `id` thì thứ tự là duy nhất.
</details>

<details>
<summary>3. Request đặt vé gửi kèm `totalAmount`. Máy chủ nên làm gì với nó?</summary>

Không dùng nó để tính tiền. Giá phải lấy từ database rồi tự tính. Nếu muốn, có thể so với số phía gọi gửi lên để báo "giá đã thay đổi" trước khi thu tiền.
</details>
