---
title: "Mạng và HTTP"
seoTitle: "Chuyện gì xảy ra khi gõ một URL? DNS, TCP, TLS, HTTP"
description: "Các bước từ lúc gõ địa chỉ tới lúc nhận dữ liệu: DNS, TCP, TLS, HTTP, và vì sao mỗi lần đi về qua mạng đều tốn thời gian."
hint: "từ URL tới phản hồi"
group: "foundation"
order: 2
stage: 0
---

## Vấn đề

API danh sách sự kiện xử lý trong 20 ms, log của máy chủ ghi rõ như vậy. Nhưng người dùng than trang mở mất nửa giây. Phần thời gian còn lại đi đâu?

Nó nằm ở mạng: tìm địa chỉ, mở kết nối, thỏa thuận mã hóa, rồi mới gửi được request đầu tiên. Không biết các bước này thì bạn sẽ đi tối ưu 20 ms của máy chủ trong khi 480 ms nằm ở chỗ khác.

## Ý tưởng

Mỗi lần gửi đi và chờ trả lời qua mạng gọi là một **vòng đi về** (round trip, viết tắt RTT). Thời gian này phụ thuộc chủ yếu vào khoảng cách, máy mạnh hơn cũng không rút ngắn được. Muốn nhanh thì phải **bớt số vòng**, hoặc đưa máy chủ lại gần người dùng.

Bấm qua từng bước để đếm số vòng đi về trước khi người dùng thấy được dữ liệu:

```simulation
mang-va-http
```

## Khi mở https://ve.example/api/events

```sequence
c: Trình duyệt
dns: DNS
s: Máy chủ
c -> dns: ve.example ở đâu?
dns --> c: địa chỉ IP
c -> s: TCP: xin mở kết nối
s --> c: đồng ý
c -> s: TLS: thỏa thuận khóa
s --> c: chứng chỉ, khóa
c -> s: GET /api/events
s --> c: 200 OK, dữ liệu JSON
caption: Trước khi có byte dữ liệu đầu tiên, trình duyệt đã đi về vài vòng.
```

1. **DNS** đổi tên miền thành địa chỉ IP.
2. **TCP** mở kết nối tới IP đó, cổng 443. Mất một vòng.
3. **TLS** xác minh máy chủ và thỏa thuận khóa mã hóa. Mất một vòng với TLS 1.3, hai vòng với TLS 1.2.
4. **HTTP** gửi request và nhận phản hồi. Mất một vòng cộng thời gian xử lý.

Giả sử mỗi vòng mất 100 ms, dùng TLS 1.3 và đã biết sẵn địa chỉ IP. Request đầu tiên mất 3 × 100 + 20 = 320 ms, trong đó máy chủ chỉ làm việc 20 ms. Request thứ hai dùng lại kết nối đó chỉ mất 120 ms.

Vì vậy kết nối luôn được **giữ lại để dùng tiếp** (keep-alive). Điều này đúng cả với kết nối từ ứng dụng tới database hay tới service khác: mở mới cho mỗi lời gọi là lãng phí.

Bạn đo được từng bước bằng `curl`. Các số là thời gian cộng dồn tính từ lúc bắt đầu:

```bash
curl -s -o /dev/null -w 'DNS       %{time_namelookup}s
TCP       %{time_connect}s
TLS       %{time_appconnect}s
Byte đầu  %{time_starttransfer}s
' https://example.com
```

## DNS

DNS giống danh bạ: hỏi tên, trả về địa chỉ. Trình duyệt và hệ điều hành đều nhớ kết quả, hết mới hỏi tới máy chủ DNS. Kết quả được nhớ trong khoảng thời gian gọi là **TTL**.

Hệ quả khi vận hành: đổi địa chỉ IP **không có hiệu lực ngay**. Nếu TTL là một giờ, có người sẽ tiếp tục vào máy cũ trong một giờ nữa. Trước khi chuyển máy, hãy hạ TTL xuống thấp và chờ hết TTL cũ, rồi mới đổi.

## TCP và UDP

| | TCP | UDP |
|---|---|---|
| Kết nối | Bắt tay trước khi gửi | Gửi luôn |
| Bảo đảm | Đủ, đúng thứ tự, tự gửi lại nếu mất | Không bảo đảm |
| Hợp với | Web, API, database | Gọi video, game, DNS |

Với gọi video, một khung hình tới muộn thì vô dụng, bỏ luôn tốt hơn là chờ gửi lại. Với đơn đặt vé, thiếu một byte cũng không được.

## TLS và HTTPS

HTTPS là HTTP chạy bên trong một kênh đã mã hóa bằng TLS. Nó cho ba thứ:

- Người ở giữa không đọc được nội dung.
- Người ở giữa không sửa được mà không bị phát hiện.
- Bạn biết mình đang nói chuyện với đúng máy chủ, nhờ chứng chỉ.

TLS thường kết thúc ở load balancer hoặc CDN. Từ đó vào tới ứng dụng là mạng nội bộ, và bạn phải tự quyết định có mã hóa tiếp đoạn này không.

## HTTP

Request gồm method, đường dẫn, header và body:

```http
POST /api/bookings HTTP/1.1
Host: ve.example
Authorization: Bearer <token>
Content-Type: application/json

{"eventId": 1, "seatIds": [10, 11]}
```

HTTP **không nhớ trạng thái**. Mỗi request độc lập, nên request nào cũng phải tự mang thông tin đăng nhập. Đây là điểm tốt khi mở rộng: request sau có thể vào một máy khác mà vẫn xử lý được.

### Method nào gửi lại được

| Method | Dùng để | Idempotent |
|---|---|---|
| GET | Đọc | Có |
| PUT | Thay thế toàn bộ | Có |
| DELETE | Xóa | Có |
| POST | Tạo mới, hành động | Không |

**Idempotent** nghĩa là gọi nhiều lần thì tác động lên máy chủ giống như gọi một lần. Khái niệm này quan trọng vì mạng có thể đứt đúng lúc chờ phản hồi:

```sequence
c: Trình duyệt
s: Máy chủ
c -> s: POST /api/bookings
s -> s: tạo đơn thứ nhất
warn c,s: Mất mạng, phản hồi không tới nơi
c -> s: không thấy trả lời, gửi lại POST
s -> s: tạo đơn thứ hai
caption: Không nhận được phản hồi không có nghĩa là máy chủ chưa làm.
```

Cách xử lý nằm ở bài [Idempotency và retry](/system-design/idempotency-va-retry).

### Mã trạng thái

| Nhóm | Nghĩa | Hay gặp |
|---|---|---|
| 2xx | Thành công | 200, 201 |
| 3xx | Chuyển hướng, hoặc dùng lại bản đã có | 301, 304 |
| 4xx | Lỗi do phía gọi, gửi lại y hệt cũng vô ích | 400, 401, 403, 404, 409 |
| 5xx | Lỗi do máy chủ, gửi lại có thể được | 500, 503 |

Vài mã phá lệ: 429 thuộc nhóm 4xx nhưng nghĩa là "gửi quá nhanh", chờ một lúc rồi gửi lại là được.

### Các phiên bản

- **HTTP/1.1:** mỗi kết nối xử lý lần lượt từng request, nên trình duyệt mở nhiều kết nối song song.
- **HTTP/2:** nhiều request chạy xen kẽ trên một kết nối TCP.
- **HTTP/3:** chạy trên QUIC, xây trên UDP. Bắt tay kết nối và mã hóa gộp làm một vòng. Mất một gói tin thì chỉ luồng liên quan phải chờ.

## Khi máy chủ cần chủ động báo tin

HTTP thông thường là bên gọi hỏi, máy chủ trả lời. Muốn sơ đồ ghế tự cập nhật thì có ba cách:

| Cách | Hoạt động | Hợp khi |
|---|---|---|
| Polling | Vài giây hỏi lại một lần | Chậm vài giây không sao, muốn đơn giản |
| Server-Sent Events | Máy chủ giữ kết nối và đẩy xuống một chiều | Thông báo, tiến độ, giá |
| WebSocket | Kết nối hai chiều giữ lâu | Chat, game, cùng sửa tài liệu |

## Đánh đổi

| Lựa chọn | Được | Mất |
|---|---|---|
| Giữ kết nối lâu | Bớt vòng đi về | Máy chủ tốn bộ nhớ cho mỗi kết nối đang mở |
| TTL của DNS dài | Ít phải hỏi lại | Đổi địa chỉ lâu có hiệu lực |
| WebSocket thay polling | Tin tới ngay | Khó chia tải và triển khai, vì kết nối gắn với một máy |

## Khi nào dùng

Kiến thức này giúp bạn khi:

- Trang chậm mà log máy chủ báo nhanh.
- Chuyển máy chủ hoặc đổi tên miền.
- Quyết định cách gửi lại khi lỗi, và API nào được phép gửi lại.

## Khi nào chưa cần

- Tự chỉnh thông số TCP hay TLS. Mặc định của hệ điều hành và web server đã hợp với đa số trường hợp.
- WebSocket cho dữ liệu đổi vài phút một lần. Polling là đủ và dễ vận hành hơn.

## Trong thực tế

- **CDN** đặt máy gần người dùng để rút ngắn mỗi vòng đi về. Xem [CDN và object storage](/system-design/cdn-va-object-storage).
- **Nginx** giữ kết nối với trình duyệt nhưng tới ứng dụng phía sau có thể mở mới mỗi lần, tùy phiên bản và cấu hình. Hãy kiểm tra `keepalive` trong khối `upstream`.
- **Tab Network của trình duyệt** có biểu đồ thời gian cho từng request, tách riêng DNS, kết nối, TLS và thời gian chờ máy chủ. Nên mở nó trước khi tối ưu bất cứ thứ gì.

## Tự kiểm tra

<details>
<summary>1. Vì sao request thứ hai tới cùng máy chủ thường nhanh hơn request đầu?</summary>

Request thứ hai dùng lại kết nối đã mở, không phải hỏi DNS, bắt tay TCP và TLS lần nữa.
</details>

<details>
<summary>2. Client gửi đặt ghế rồi mất mạng trước khi nhận phản hồi. Client có biết đơn đã được tạo chưa?</summary>

Không. Có thể request chưa tới nơi, cũng có thể đơn đã tạo mà phản hồi bị mất. Gửi lại POST có thể tạo thêm đơn, nên API cần một cách nhận ra đây là cùng một yêu cầu.
</details>

<details>
<summary>3. Người dùng ở châu lục khác thấy trang chậm, máy chủ xử lý chỉ 10 ms. Nên làm gì trước?</summary>

Giảm số vòng đi về và rút ngắn quãng đường: dùng CDN cho file tĩnh, giữ kết nối, gộp các lời gọi API liên tiếp. Tối ưu 10 ms của máy chủ gần như không thay đổi gì.
</details>
