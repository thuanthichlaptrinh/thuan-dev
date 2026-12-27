---
title: "Cấu hình và log"
seoTitle: "Biến môi trường, secret, log JSON, request ID và health check cho backend"
description: "Đưa cấu hình ra ngoài code, giữ secret khỏi Git và image, ghi log tìm được theo từng request, và báo đúng lúc ứng dụng còn sống hay sẵn sàng."
hint: "cấu hình, secret, log, health check"
group: "operations"
order: 72
stage: 6
---

## Khái niệm

**Cấu hình** (configuration) là những giá trị thay đổi theo nơi chạy, như địa chỉ database. Chúng nằm ngoài code, thường ở **biến môi trường**: các giá trị mà hệ điều hành đưa cho chương trình lúc khởi động.

**Secret** là cấu hình phải giữ kín, như mật khẩu và khóa API. Không bao giờ đưa secret lên Git.

**Log** là các dòng ghi lại những gì ứng dụng đã làm, kèm thời gian. Đây là nguồn thông tin chính khi tìm lỗi trên máy chủ.

| Mức log | Dùng khi |
|---|---|
| `DEBUG` | Chi tiết, chỉ bật khi tìm lỗi |
| `INFO` | Việc bình thường đáng ghi lại |
| `WARN` | Có điều bất thường nhưng vẫn chạy |
| `ERROR` | Một việc bị hỏng |

**Health check** là đường dẫn để công cụ khác hỏi ứng dụng còn chạy tốt không.

## Vấn đề thực tế

Bạn vừa đưa bản mới của hệ thống đặt vé lên. Ứng dụng khởi động bình thường, trang chủ mở được. Hai giờ sau, khách đầu tiên bấm thanh toán thì lỗi: máy chủ thiếu khóa của cổng thanh toán.

Bạn mở log ra tìm và thấy hàng nghìn dòng như thế này:

```text
Bắt đầu thanh toán
Bắt đầu thanh toán
Lỗi: undefined
Xong
```

Lỗi của ai? Đơn nào? Dòng "Xong" thuộc về lượt nào? Không trả lời được.

## Cấu hình nằm ngoài code

Cùng một [image](/backend/dua-len-may-chu) chạy ở máy bạn, máy thử nghiệm và máy thật. Thứ khác nhau giữa các nơi đó là **cấu hình**, và nó được đưa vào qua biến môi trường.

| Biến | Ví dụ | Thiếu thì |
|---|---|---|
| `PORT` | `8080` | Dùng mặc định 8080 |
| `LOG_LEVEL` | `info` | Dùng mặc định `info` |
| `HOLD_MINUTES` | `10` | Dùng mặc định 10 |
| `DATABASE_URL` | `postgres://...` | Dừng ngay |
| `PAYMENT_API_KEY` | (secret) | Dừng ngay |
| `PAYMENT_MODE` | `live` hoặc `fake` | Dừng ngay |

Chỉ đặt mặc định khi dùng nhầm nó cũng vô hại. Nếu `PAYMENT_MODE` mặc định là `fake`, quên đặt trên máy thật là phát vé miễn phí mà không có lỗi nào hiện ra.

Quy tắc nghiệp vụ như "tối đa 4 ghế mỗi đơn" giống nhau ở mọi nơi, nên cứ để trong code.

## Kiểm tra lúc khởi động

Đọc biến môi trường ở **một chỗ**, ngay khi ứng dụng khởi động, trước khi mở cổng:

1. Đọc tất cả biến, đổi sang đúng kiểu. Biến môi trường luôn là chuỗi. Ở nhiều ngôn ngữ, chuỗi `"false"` được coi là đúng.
2. Kiểm tra từng giá trị: có mặt, đúng kiểu, trong khoảng hợp lý.
3. Có lỗi thì in ra **toàn bộ** lỗi rồi thoát với mã khác 0.
4. Không lỗi thì tạo một object cấu hình không đổi được, và phần còn lại của code chỉ dùng object đó.

Thông báo nên đủ để người khác tự sửa, nhưng không in giá trị của secret:

```text
Không khởi động được, cấu hình sai:
- PAYMENT_API_KEY: chưa đặt
- HOLD_MINUTES: "mười" không phải số nguyên
```

Nhờ vậy lỗi lộ ra lúc bạn đang phát hành, không phải lúc khách trả tiền.

## Secret

Secret là cấu hình mà lộ ra thì có hại: mật khẩu database, khóa thanh toán, khóa ký token.

**Không nằm trong Git.** Đưa `.env` vào `.gitignore`, và commit một file `.env.example` chỉ có tên biến. Kiểm tra lại bằng lệnh dưới đây, không in ra gì là đúng:

```bash
git ls-files .env
```

**Không nằm trong image.** Ai kéo được image đều xem được mọi lớp của nó. Chép `.env` vào rồi xóa ở lệnh sau vẫn còn trong lớp trước. Giá trị truyền qua `ARG` hay `ENV` cũng có thể hiện ra trong `docker history`. Nếu lúc build cần secret, ví dụ để tải thư viện riêng, hãy gắn tạm:

```dockerfile
RUN --mount=type=secret,id=npmrc,target=/app/.npmrc npm ci
```

```bash
docker build --secret id=npmrc,src=$HOME/.npmrc .
```

Lúc chạy, secret nằm trong `.env` trên máy chủ với quyền `chmod 600`, hoặc trong kho secret của nhà cung cấp cloud.

### Khi lỡ lộ

Xóa ở commit sau không cứu được, như bài [Bảo mật cơ bản](/system-design/bao-mat#secret) đã nói. Làm theo thứ tự:

1. **Thu hồi khóa cũ và tạo khóa mới ngay.** Đừng chờ dọn xong Git.
2. Đưa khóa mới lên máy chủ và khởi động lại ứng dụng.
3. Xem nhật ký của dịch vụ đó: khóa cũ đã bị ai dùng chưa, từ lúc nào.
4. Tìm nguyên nhân và chặn lại, ví dụ bật công cụ quét secret trước khi push.

Riêng PostgreSQL có hai điều dễ nhầm. Sửa `POSTGRES_PASSWORD` trong Compose **không** đổi mật khẩu của database đã có dữ liệu, vì image chỉ đọc biến đó ở lần tạo đầu tiên. Phải đổi bằng lệnh `\password ticketing` trong `psql`. Và đổi xong, các kết nối đang mở vẫn dùng tiếp được. Nếu nghi có người lạ, hãy ngắt chúng bằng `pg_terminate_backend`.

## Log có cấu trúc

Mỗi sự việc là một dòng JSON, với các trường có tên cố định:

```json
{"time":"2026-12-27T03:15:42.120Z","level":"info","request_id":"7f3a9c","event":"booking_created","user_id":7,"booking_id":55,"duration_ms":48}
{"time":"2026-12-27T03:15:45.310Z","level":"error","request_id":"7f3a9c","event":"payment_failed","booking_id":55,"error":"connection timeout","duration_ms":3000}
```

Có trường thì lọc được theo đơn, theo người dùng, theo loại lỗi. Dùng thư viện log để tạo JSON, đừng tự nối chuỗi: một dấu ngoặc kép trong tên sự kiện là hỏng cả dòng.

Ghi ra **stdout**, không tự ghi file. Với Docker, nhớ giới hạn dung lượng, vì driver `json-file` mặc định giữ log không giới hạn cho tới khi đầy đĩa. Thêm vào dịch vụ `app` trong Compose:

```yaml
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
```

### Mức log

| Mức | Dùng khi | Ví dụ |
|---|---|---|
| `error` | Một việc thất bại và cần người xem | Trừ tiền xong nhưng không lưu được đơn |
| `warn` | Bất thường nhưng hệ thống tự xử lý được | Gọi cổng thanh toán lần hai mới được |
| `info` | Sự việc bình thường đáng lưu | Tạo đơn, hủy đơn, ứng dụng khởi động |
| `debug` | Chi tiết để tìm lỗi, thường tắt trên máy thật | Dữ liệu ghế trước khi khóa |

Ghế đã có người mua là `info`, không phải `error`. Đó là quy tắc chạy đúng.

Mỗi lỗi chỉ ghi **một lần**, ở nơi xử lý nó. Lớp nào cũng ghi rồi ném tiếp thì một lỗi trông như bốn sự cố.

## Mã request đi xuyên suốt

Nhiều request chạy xen kẽ nên các dòng log cũng xen kẽ. Gắn cho mỗi request một mã, và mọi dòng log của nó đều mang mã đó.

```sequence
c: Trình duyệt
p: Reverse proxy
app: Ứng dụng
pay: Cổng thanh toán
c -> p: POST /api/bookings
p -> app: X-Request-Id: 7f3a9c
note app: Mọi dòng log mang 7f3a9c
app -> pay: gửi kèm 7f3a9c
pay --> app: lỗi
app --> c: 502, X-Request-Id: 7f3a9c
caption: Người dùng gửi lại mã này là bạn tìm được đúng lượt gọi của họ.
```

- Tạo mã ở điểm vào đầu tiên. Với Caddy, thêm `header_up X-Request-Id {http.request.uuid}` trong khối `reverse_proxy`. Không có proxy thì ứng dụng tự tạo.
- Không tin mã do người dùng gửi lên. Tạo mã mới, hoặc chỉ nhận chuỗi ngắn gồm chữ, số và dấu gạch nối.
- Đừng truyền mã qua tham số của từng hàm. Các ngôn ngữ có chỗ để dữ liệu riêng của mỗi request: MDC trong Java, `AsyncLocalStorage` trong Node, `contextvars` trong Python. Với PHP kiểu truyền thống, mỗi request chạy tách biệt nên một biến dùng chung là đủ.
- Việc đẩy vào hàng đợi cũng phải mang theo mã.

Tìm mọi dòng của một lượt gọi, bỏ qua những dòng không phải JSON:

```bash
docker compose logs --no-log-prefix app | jq -cR 'fromjson? | objects | select(.request_id == "7f3a9c")'
```

Khi có nhiều dịch vụ, bước tiếp theo là trace. Xem [SLO và giám sát](/system-design/slo-va-giam-sat#ba-loại-dữ-liệu).

## Không ghi những gì

Log được chép đi nhiều nơi và nhiều người đọc được. Đừng ghi:

- Mật khẩu, token, cookie, header `Authorization`, mã đặt lại mật khẩu.
- Số thẻ, và thông tin cá nhân không cần cho việc tìm lỗi. Ghi `user_id` thay cho email.
- Toàn bộ body của request. Hôm nay nó vô hại, mai có người thêm trường `password`.
- URL đầy đủ khi trên đó có token, như link đặt lại mật khẩu.

**Chọn trường được ghi** an toàn hơn liệt kê trường phải che, vì danh sách phải che luôn thiếu. Kiểm tra bằng cách đăng nhập với một mật khẩu dễ nhận ra rồi tìm nó, kết quả phải là 0:

```bash
docker compose logs app | grep -c 'mat-khau-thu-9431'
```

## Còn sống khác với sẵn sàng

| | Liveness | Readiness |
|---|---|---|
| Câu hỏi | Tiến trình có bị treo không? | Có nên gửi request vào lúc này không? |
| Đường dẫn | `/health/live` | `/health/ready` |
| Trả lỗi khi | Chính nó không trả lời nổi | Đang khởi động, hoặc đang tắt |
| Trả lỗi thì | Khởi động lại | Tạm ngừng gửi request, không khởi động lại |

**Liveness không được kiểm tra database.** Database hỏng thì khởi động lại ứng dụng không sửa được gì, chỉ khiến mọi bản cùng khởi động lại đúng lúc hệ thống đang yếu.

Readiness có nên kiểm tra database không thì phải cân nhắc. Mọi bản cùng báo chưa sẵn sàng cũng là ngừng toàn bộ, như bài [Load balancer](/system-design/load-balancer#phát-hiện-instance-hỏng) đã phân tích. Cách dễ chịu là chỉ kiểm tra lúc khởi động, còn sau đó để ứng dụng trả 503 cho những API cần database.

Trong Compose, thêm vào dịch vụ `app`:

```yaml
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:8080/health/ready').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
      interval: 10s
      timeout: 3s
      retries: 3
      start_period: 20s
```

Dùng `node` vì image `slim` không có `curl`. Khi phát hành, `docker compose up -d --wait` sẽ chờ tới lúc đạt và báo lỗi nếu không đạt. Lưu ý: Compose chỉ đánh dấu container là `unhealthy`, **không** tự khởi động lại nó. `restart` chỉ có tác dụng khi tiến trình thoát. Kubernetes thì có, khi liveness hỏng.

## Đánh đổi

| Lựa chọn | Được | Mất |
|---|---|---|
| Dừng ngay khi cấu hình sai | Lỗi lộ ra lúc phát hành | Thiếu một biến phụ cũng không khởi động được |
| Log JSON | Lọc và thống kê dễ | Khó đọc bằng mắt, nên khi viết code hãy bật định dạng dễ đọc |
| Ghi nhiều log | Có đủ dữ liệu khi cần | Tốn chỗ, tốn tiền, dễ lộ dữ liệu |

## Khi nào chưa cần

- Kho secret riêng như Vault, khi mới có một máy chủ.
- Hệ thống gom log tập trung, khi mới có một ứng dụng. Nhưng hãy ghi JSON và mã request ngay từ đầu, vì thêm sau rất mất công.

## Tự kiểm tra

<details>
<summary>1. Khóa thanh toán bị commit lên kho công khai trong 5 phút rồi được xóa bằng force push. Có cần đổi khóa không?</summary>

Có. Có những chương trình quét kho công khai liên tục, 5 phút là quá đủ. Commit cũ cũng có thể còn trong bản sao của người khác. Đổi khóa trước, dọn lịch sử sau.
</details>

<details>
<summary>2. Liveness có truy vấn database. Database bảo trì 2 phút, chuyện gì xảy ra trên Kubernetes?</summary>

Mọi bản ứng dụng trượt liveness và bị khởi động lại, có thể nhiều lần. Các request không cần database cũng hỏng theo. Khi database trở lại, tất cả cùng mở kết nối một lúc.
</details>

<details>
<summary>3. Khách báo "8 giờ tối qua tôi không đặt được vé". Bạn cần có gì trong log để trả lời?</summary>

Thời gian kèm múi giờ, `user_id`, tên sự việc và mã request. Lọc theo `user_id` quanh giờ đó để tìm ra mã request, rồi lọc theo mã để thấy toàn bộ diễn biến. Nếu trang lỗi có hiện mã request cho khách thì bỏ qua được bước đầu.
</details>
