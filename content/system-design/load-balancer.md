---
title: "Load balancer"
seoTitle: "Load balancer là gì? Thuật toán và health check"
description: "Đứng trước nhiều instance, chia request cho chúng và tự bỏ qua instance đang hỏng để người dùng không nhận ra."
hint: "chia request, né máy hỏng"
group: "scaling"
order: 13
stage: 2
---

## Vấn đề

Ứng dụng đặt vé đã chạy ba instance. Nhưng trình duyệt chỉ biết một địa chỉ. Ai quyết định request nào vào máy nào? Và khi máy số 2 chết, làm sao để không ai bị gửi vào đó nữa?

Có thể khai báo cả ba IP trong DNS. Nhưng DNS không biết máy nào đang hỏng, và kết quả còn được nhớ lại ở phía người dùng theo TTL. Gỡ một IP ra rồi vẫn có người tiếp tục vào đó thêm một lúc.

## Ý tưởng

Đặt một thành phần ở giữa, có một địa chỉ cố định. Nó nhận mọi request, chọn một instance còn sống rồi chuyển request tới.

```flow
client: Trình duyệt (client) @ 0,1
lb*: Load balancer (balancer) @ 1,1 | một địa chỉ
app1: Instance 1 (service) @ 2,0
app2: Instance 2 (service) @ 2,1 | đang hỏng
app3: Instance 3 (service) @ 2,2
client -> lb: HTTPS
lb -> app1: chuyển tiếp
lb -> app3: chuyển tiếp
caption: Người dùng chỉ biết load balancer. Instance hỏng bị bỏ qua, các instance còn lại nhận phần của nó.
```

Nhờ đó bạn thêm, bớt, thay instance lúc nào cũng được mà địa chỉ bên ngoài không đổi.

Bấm qua từng bước để xem load balancer chia request thế nào, và làm gì khi một máy chết:

```simulation
load-balancer
```

## Chọn instance nào

| Thuật toán | Cách chọn | Hợp khi |
|---|---|---|
| Round robin | Lần lượt 1, 2, 3 rồi quay lại | Các request tốn công gần như nhau |
| Weighted round robin | Như trên, máy mạnh nhận nhiều hơn | Các máy có cấu hình khác nhau |
| Least connections | Máy đang xử lý ít request nhất | Request lúc nhanh lúc chậm |
| Hash theo IP hoặc khóa | Cùng một khóa luôn về cùng một máy | Muốn tận dụng cache riêng của từng máy |

Round robin là mặc định của Nginx và đủ tốt cho phần lớn ứng dụng. Nó có vấn đề khi thời gian xử lý chênh nhau nhiều: một máy có thể xui nhận liền mấy request nặng. Khi đó least connections chia đều hơn.

Cấu hình Nginx cho ba instance:

```nginx
upstream ticketing {
    least_conn;
    server 10.0.0.11:8080;
    server 10.0.0.12:8080;
    server 10.0.0.13:8080;
}

server {
    listen 80;

    location / {
        proxy_pass http://ticketing;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Các header `X-Forwarded-*` cần thiết vì ứng dụng giờ chỉ thấy kết nối từ load balancer. Không có chúng, mọi request trông như đến từ cùng một IP.

**Lưu ý bảo mật:** ai cũng tự gửi được header `X-Forwarded-For`. Ứng dụng chỉ nên tin phần do load balancer của mình thêm vào.

## Phát hiện instance hỏng

**Health check chủ động:** cứ vài giây, load balancer gọi một đường dẫn như `/health`. Sai vài lần liên tiếp thì ngừng gửi request tới máy đó. Trả lời đúng trở lại thì đưa vào.

**Health check thụ động:** nhìn vào request thật. Nginx bản mã nguồn mở làm theo cách này: mặc định một lần lỗi kết nối hoặc timeout thì tạm bỏ qua máy đó trong 10 giây (`max_fails=1 fail_timeout=10s`).

Nên kiểm tra gì trong `/health`?

- Chỉ trả 200 khi ứng dụng khởi động xong và nhận được request.
- Cẩn thận khi kiểm tra cả database. Database chậm một chút thì **mọi** instance cùng báo hỏng, load balancer bỏ hết, và một sự cố nhỏ thành ngừng toàn bộ.

## Tắt một instance mà không làm rơi request

Khi cập nhật phiên bản, tắt ngang một instance sẽ làm hỏng các request nó đang xử lý. Thứ tự đúng:

```sequence
lb: Load balancer
app: Instance 1
app -> app: nhận lệnh dừng
app --> lb: health check báo ngừng nhận
note lb,app: Load balancer không gửi request mới
app -> app: làm nốt việc dở
app -> app: thoát
caption: Ngừng nhận trước, làm nốt việc dở, rồi mới thoát. Cách này gọi là graceful shutdown.
```

Làm lần lượt từng máy như vậy gọi là **rolling deploy**. Trong lúc đó phiên bản cũ và mới chạy song song, nên API và cấu trúc database phải dùng được cho cả hai.

## Layer 4 và layer 7

| | Layer 4 | Layer 7 |
|---|---|---|
| Nhìn thấy | IP, cổng, kết nối TCP | Cả nội dung HTTP: đường dẫn, header, cookie |
| Chia theo | Kết nối | Từng request |
| Làm thêm được | Ít | Kết thúc TLS, chia theo đường dẫn, nén, giới hạn tần suất |
| Tốn công xử lý | Ít hơn | Nhiều hơn |

Với web và API, layer 7 thường tiện hơn. Layer 4 hợp với giao thức không phải HTTP, hoặc khi cần độ trễ thấp nhất.

Một điểm dễ vấp: HTTP/2 và gRPC gửi nhiều request trên một kết nối giữ lâu. Chia theo kết nối ở layer 4 thì cả loạt request đó dồn về một máy.

## Load balancer cũng có thể hỏng

Mọi request đi qua một chỗ thì chỗ đó hỏng là mất hết. Cách thường làm là chạy hai load balancer dùng chung một IP ảo, một cái chính và một cái chờ thay thế. Dịch vụ load balancer của các nhà cung cấp cloud đã lo sẵn phần này.

## Đánh đổi

| Được | Mất |
|---|---|
| Chia tải, thêm bớt instance dễ dàng | Mỗi request đi thêm một chặng mạng |
| Instance hỏng được bỏ qua tự động | Thêm một thành phần phải chạy dự phòng |
| Một nơi để đặt TLS, log, giới hạn tần suất | Cấu hình sai ở đây ảnh hưởng toàn bộ |

## Khi nào dùng

- Có từ hai instance trở lên.
- Muốn cập nhật phiên bản không ngừng phục vụ.
- Cần một điểm vào chung cho nhiều service, chia theo đường dẫn.

## Khi nào chưa cần

- Chỉ có một instance. Reverse proxy như Nginx vẫn hữu ích cho TLS và file tĩnh, nhưng chưa có gì để chia.
- Nền tảng triển khai đã có sẵn, ví dụ các dịch vụ chạy container hoặc serverless.

## Trong thực tế

- **Nginx** và **HAProxy** là hai lựa chọn tự vận hành phổ biến. HAProxy có health check chủ động ngay trong bản miễn phí.
- **AWS** tách thành Application Load Balancer (layer 7) và Network Load Balancer (layer 4).
- **Kubernetes** chia request giữa các pod bằng `Service`, và dùng `readinessProbe` để biết pod nào sẵn sàng.
- Nginx tự thử máy khác khi kết nối tới một máy bị lỗi. Với `POST` đã gửi đi rồi thì mặc định nó **không** thử lại, vì có thể tạo hai đơn. Xem [Idempotency và retry](/system-design/idempotency-va-retry).

## Tự kiểm tra

<details>
<summary>1. Vì sao không dùng luôn DNS với nhiều IP thay cho load balancer?</summary>

DNS không biết máy nào hỏng, và phía người dùng nhớ kết quả theo TTL. Gỡ IP của máy hỏng ra thì một số người vẫn tiếp tục vào đó cho tới khi hết hạn.
</details>

<details>
<summary>2. Health check gọi tới database. Database quá tải trong 20 giây thì chuyện gì xảy ra?</summary>

Mọi instance cùng báo hỏng và bị bỏ ra, nên cả những trang không cần database cũng ngừng chạy. Thường chỉ nên kiểm tra bản thân instance, còn lỗi database thì xử lý trong ứng dụng.
</details>

<details>
<summary>3. Có request tìm kiếm mất 3 giây và request xem ghế mất 20 ms. Nên dùng round robin hay least connections?</summary>

Least connections. Round robin chia đều số lượng chứ không chia đều công việc, nên một máy có thể nhận dồn nhiều request nặng.
</details>
