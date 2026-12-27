---
title: "Lỗi hay gặp"
seoTitle: "Lỗi hay gặp khi làm backend và cách tìm nguyên nhân"
description: "Tra từ triệu chứng ra bài cần đọc, và cách lần tới nguyên nhân khi chưa biết lỗi nằm ở đâu."
hint: "tra từ triệu chứng ra bài cần đọc"
group: "guide"
order: 90
stage: 9
---

## 1. Tìm bài theo lỗi

| Bạn đang gặp | Xem xét |
|---|---|
| Không biết việc nào làm ở trình duyệt, việc nào làm ở máy chủ | [Backend là gì](/backend/backend-lam-gi) |
| Framework báo 404 hoặc 405 mà không hiểu vì sao | [Viết server không cần framework](/backend/server-khong-framework) |
| Server báo cổng đang bận, hoặc máy khác không gọi vào được | [Viết server không cần framework](/backend/server-khong-framework) |
| Gọi bằng `curl` thì được, từ trang web thì bị chặn | [Cookie và CORS](/backend/cookie-va-cors) |
| Báo cáo cộng ra số tiền lớn gấp mấy lần thực tế | [SQL cần biết](/backend/sql-can-biet) |
| Lọc bằng SQL mà thiếu mất vài dòng, không báo lỗi | [SQL cần biết](/backend/sql-can-biet) |
| Phân vân nên tách mấy bảng, dùng kiểu dữ liệu nào cho tiền và giờ | [Thiết kế bảng](/backend/thiet-ke-bang) |
| Sửa một chỗ mà chỗ khác vẫn hiện thông tin cũ | [Chuẩn hóa dữ liệu](/backend/chuan-hoa) |
| Máy mình chạy được, máy khác báo thiếu cột | [Migration database](/backend/migration) |
| Đổi tên cột làm hỏng hệ thống lúc deploy | [Migration database](/backend/migration) |
| Một trang sinh ra hàng chục câu SQL giống nhau | [ORM và lỗi N+1](/backend/orm-va-n-cong-1) |
| Dữ liệu gửi lên sai mà API trả 500, lộ cả tên bảng | [Kiểm tra đầu vào và xử lý lỗi](/backend/kiem-tra-dau-vao) |
| Sửa số trên đường dẫn là thấy đơn của người khác | [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen) |
| Thêm một vai trò là phải sửa code ở khắp nơi | [Vai trò và quyền](/backend/vai-tro-va-quyen) |
| Đã gỡ quyền mà người đó vẫn thao tác được | [Vai trò và quyền](/backend/vai-tro-va-quyen) |
| Đã đăng xuất mà token cũ vẫn gọi được API | [JWT, refresh token và OAuth2](/backend/jwt-va-oauth2) |
| Mở `/posts/new` lại báo id không hợp lệ | [Routing và middleware](/backend/routing-va-middleware) |
| Chạy test là gửi email hoặc gọi API thật | [Tổ chức code](/backend/to-chuc-code) |
| Muốn test một quy tắc mà phải bật cả server lẫn database | [Tổ chức code](/backend/to-chuc-code) |
| Controller dài cả nghìn dòng, không biết tách đi đâu | [MVC và Clean Architecture](/backend/mvc-va-clean-architecture) |
| Test xanh mà lên database thật thì lỗi | [Test với database thật](/backend/test-voi-database-that) |
| Muốn test cảnh nhiều người giành một ghế | [Test với database thật](/backend/test-voi-database-that) |
| Chạy trên máy mình được, lên máy chủ thì không | [Đưa lên máy chủ](/backend/dua-len-may-chu) |
| Trang không mở được, vào máy chủ không biết gõ gì | [Linux cần biết](/backend/linux-can-biet) |
| Server báo `No space left on device` hoặc `Permission denied` | [Linux cần biết](/backend/linux-can-biet) |
| Redis báo lỗi khi ghi vì đầy bộ nhớ | [Redis cần biết](/backend/redis-can-biet) |
| Không biết nên dùng RabbitMQ hay Kafka | [RabbitMQ và Kafka](/backend/rabbitmq-va-kafka) |
| Log quá nhiều mà không lần ra một request bị lỗi | [Cấu hình và log](/backend/cau-hinh-va-log) |
| API trả `200` cho mọi lỗi, phía gọi không biết xử lý | [Thiết kế API](/system-design/thiet-ke-api) |
| Đã dùng transaction mà vẫn bán trùng | [Transaction và lock](/system-design/transaction-va-lock) |
| Đang chạy thì báo hết kết nối tới database | [Concurrency và I/O](/system-design/concurrency-va-io) |

## 2. Khi chưa biết lỗi ở đâu

Đi theo thứ tự này:

1. **Đọc hết thông báo lỗi.** Lỗi thường được bọc nhiều lớp, và nguyên nhân gốc nằm ở chỗ khác nhau tùy ngôn ngữ. Java: dòng `Caused by` cuối cùng. Node.js: phần `cause` trong cùng. Python: dòng cuối của khối traceback **đầu tiên**. PHP: lỗi đầu tiên, trước chữ `Next`.
2. **Tìm dòng thuộc code của bạn gần chỗ xảy ra lỗi nhất.** Java, Node.js và PHP in nó ở phía trên, Python in ở phía dưới. Các dòng của thư viện thường chỉ là đường đi.
3. **Làm cho lỗi lặp lại được** bằng một lệnh `curl` hoặc một test. Chưa lặp lại được thì sửa xong cũng không biết đã hết chưa.
4. **Xem ranh giới.** Request có tới nơi không, câu SQL nào đã chạy, dịch vụ ngoài trả về gì. Lỗi thường nằm ở chỗ hai bên hiểu khác nhau.
5. **Đổi một thứ mỗi lần.** Đổi ba thứ mà hết lỗi thì vẫn chưa biết vì sao.
6. **Viết test cho lỗi đó** trước khi sửa, để nó không quay lại.

## 3. Những thói quen che lỗi

- **Bắt lỗi rồi bỏ trống.** Lỗi vẫn xảy ra, chỉ là không ai biết. Không xử lý được thì để nó đi tiếp lên trên.
- **Ghi log rồi ném lại** ở mọi lớp. Một lỗi thành năm đoạn log giống nhau. Ghi một lần, ở nơi xử lý cuối cùng.
- **Trả `null` khi không tìm thấy** mà không nói rõ. Lỗi hiện ra ở một chỗ rất xa. Dùng kiểu cho biết có thể thiếu, hoặc ném lỗi có tên rõ ràng.
- **Thử lại mọi lỗi.** Dữ liệu sai thì thử lại bao nhiêu lần cũng sai. Chỉ thử lại lỗi tạm thời, xem [Idempotency và retry](/system-design/idempotency-va-retry).
