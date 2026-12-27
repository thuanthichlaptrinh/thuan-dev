---
title: "Câu hỏi ôn tập"
seoTitle: "Câu hỏi ôn tập và phỏng vấn backend cơ bản"
description: "Câu hỏi tự kiểm tra theo lộ trình backend: lập trình, SQL, API, bảo mật, kiến trúc và DevOps. Có đáp án ẩn."
hint: "tự kiểm tra sau mỗi giai đoạn"
group: "guide"
order: 91
stage: 9
---

Trả lời thành lời trước, rồi mới mở đáp án. Với giai đoạn 4, 8 và 9, dùng [câu hỏi ôn tập System Design](/system-design/on-tap).

## Giai đoạn 1: Nền tảng lập trình

<details>
<summary>1. Tìm một phần tử trong danh sách 1 triệu dòng, lặp lại 10.000 lần. Nên đổi gì?</summary>

Chuyển sang tập hợp hoặc bảng băm. Tìm trong danh sách phải đi từng phần tử, nên tổng cộng có thể tới 10 tỉ lần so sánh. Tra trong bảng băm trung bình chỉ mất một bước.
</details>

<details>
<summary>2. Vì sao file khóa phiên bản thư viện phải đưa vào Git?</summary>

Để máy bạn, máy đồng nghiệp và máy chủ cài đúng cùng phiên bản. Không có nó, một thư viện ra bản mới có thể làm hỏng bản build hôm nay dù code không đổi. Với Maven, ghi phiên bản cụ thể trong `pom.xml` đóng vai trò này.
</details>

<details>
<summary>3. `GET`, `PUT`, `DELETE`, `POST`: method nào gửi lại an toàn khi mất mạng?</summary>

`GET`, `PUT` và `DELETE` được thiết kế để làm lại nhiều lần vẫn cho cùng trạng thái. `POST` thì không, gửi lại có thể tạo hai đơn, nên cần idempotency key.
</details>

<details>
<summary>4. Trang web đã kiểm tra dữ liệu. Vì sao backend phải kiểm tra lại?</summary>

Vì ai cũng gửi được request mà không qua trang web. Xem [Backend là gì](/backend/backend-lam-gi).
</details>

## Giai đoạn 2: Database

<details>
<summary>1. `INNER JOIN` và `LEFT JOIN` khác gì khi liệt kê sự kiện kèm số ghế đã bán?</summary>

`INNER JOIN` bỏ mất sự kiện chưa bán được gì. `LEFT JOIN` giữ lại, phần bên phải là `NULL`. Khi đó phải đếm một cột của bảng bên phải, như `COUNT(i.seat_id)`, để ra 0, vì `COUNT(*)` vẫn đếm dòng rỗng đó là 1. Điều kiện bỏ ghế đã hủy phải đặt trong `ON`, không đặt trong `WHERE`. Xem [SQL cần biết](/backend/sql-can-biet).
</details>

<details>
<summary>2. `WHERE cancelled_at = NULL` trả về gì?</summary>

Không dòng nào. So sánh với `NULL` cho kết quả "không biết", không phải đúng. Phải viết `cancelled_at IS NULL`.
</details>

<details>
<summary>3. Code đã kiểm tra email trùng trước khi thêm. Còn cần `UNIQUE` không?</summary>

Cần. Hai request đăng ký cùng lúc đều kiểm tra và thấy chưa có, rồi cùng thêm. Chỉ ràng buộc trong database mới chặn được, và code phải đổi lỗi đó thành 409.
</details>

<details>
<summary>4. Trang danh sách 20 dòng sinh ra 21 câu truy vấn. Vì sao, và sửa thế nào?</summary>

Một câu lấy danh sách, rồi mỗi dòng thêm một câu lấy dữ liệu liên quan. Viết một truy vấn lấy đúng thứ cần hiển thị, hoặc bảo ORM lấy kèm. Xem [ORM và lỗi N+1](/backend/orm-va-n-cong-1).
</details>

<details>
<summary>5. Đổi tên một cột mà không dừng hệ thống thì làm thế nào?</summary>

Thêm cột mới và ghi cả hai, chép dữ liệu cũ rồi chuyển sang đọc cột mới, cho phép cột cũ trống rồi ngừng ghi nó, cuối cùng mới xóa. Mỗi bước là một lần deploy. Xem [Migration database](/backend/migration#đổi-bảng-khi-hệ-thống-đang-chạy).
</details>

<details>
<summary>6. Đã bọc trong transaction, vì sao hai người vẫn mua được cùng một ghế?</summary>

Transaction bảo đảm các thay đổi cùng thành công hoặc cùng hủy, không ngăn hai bên cùng đọc thấy ghế trống. Cần khóa dòng, cập nhật có điều kiện, hoặc unique index. Xem [Transaction và lock](/system-design/transaction-va-lock).
</details>

## Giai đoạn 3: Xây dựng API

<details>
<summary>1. Kể bốn việc framework web thường làm giúp bạn.</summary>

Chọn hàm xử lý theo đường dẫn và method, đổi JSON thành object, kiểm tra đầu vào, đổi lỗi thành mã trạng thái. Nhiều framework còn tạo và nối các object, và quản lý transaction.
</details>

<details>
<summary>2. Vì sao không nên trả thẳng dòng dữ liệu trong bảng ra API?</summary>

Dễ lộ trường nhạy cảm như `password_hash`, và đổi tên cột là đổi luôn API của người khác.
</details>

<details>
<summary>3. An đăng nhập rồi mở đơn của Bình. Trả 403 hay 404?</summary>

404 kín đáo hơn, vì 403 xác nhận rằng đơn đó có thật. Quan trọng nhất là câu truy vấn phải lọc theo chủ đơn, để quên kiểm tra thì không ra dữ liệu. Xem [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen).
</details>

<details>
<summary>4. Khi nào dùng unit test, khi nào test với database thật?</summary>

Quy tắc nghiệp vụ như tính tiền thì dùng unit test, vì nhanh và viết được nhiều. Truy vấn, ràng buộc, migration và tranh chấp thì cần database thật. Xem [Test với database thật](/backend/test-voi-database-that).
</details>

<details>
<summary>5. Test của bạn xanh. Làm sao biết nó kiểm tra đúng thứ cần kiểm tra?</summary>

Cố ý sửa sai code rồi chạy lại. Test vẫn xanh thì nó không kiểm tra điều bạn nghĩ.
</details>

## Giai đoạn 5: Bảo mật

<details>
<summary>1. Gọi API bằng `curl` thì được, từ trang web thì bị chặn vì CORS. API có hỏng không?</summary>

Không. CORS là quy định của trình duyệt: trang ở origin này (giao thức, tên máy chủ và cổng) chỉ đọc được phản hồi từ origin khác khi máy chủ đó cho phép. `localhost:3000` và `localhost:8080` cũng là hai origin. `curl` không áp dụng quy định này. Vì vậy CORS cũng không phải cách bảo vệ API. Xem [Cookie và CORS](/backend/cookie-va-cors).
</details>

<details>
<summary>2. Vì sao không lưu token phiên nguyên bản trong database?</summary>

Ai đọc được bảng đó là dùng được phiên của mọi người. Lưu bản băm của token thì bảng bị lộ cũng không đăng nhập được.
</details>

<details>
<summary>3. Lỡ push một mật khẩu lên Git rồi xóa ở commit sau. Đã an toàn chưa?</summary>

Chưa. Nó vẫn nằm trong lịch sử, và có thể đã bị sao chép. Việc đầu tiên là đổi mật khẩu đó. Xem [Cấu hình và log](/backend/cau-hinh-va-log).
</details>

## Giai đoạn 6: Kiến trúc và clean code

<details>
<summary>1. Làm sao biết một đoạn code nên nằm ở handler, service hay repository?</summary>

Hỏi hai câu. Đổi HTTP thành dòng lệnh thì đoạn này có phải sửa không? Có thì thuộc handler. Đổi database thì sao? Có thì thuộc repository. Không cả hai thì thuộc service. Xem [Tổ chức code](/backend/to-chuc-code).
</details>

<details>
<summary>2. Đổi framework mà phải viết lại cả quy tắc tính tiền. Vấn đề nằm ở đâu?</summary>

Quy tắc đang trộn với code của framework. Phần nghiệp vụ nên là code bình thường của ngôn ngữ, không cần biết ai gọi nó.
</details>

## Giai đoạn 7: DevOps cơ bản

<details>
<summary>1. Vì sao image nên gắn thẻ theo commit thay vì chỉ dùng `latest`?</summary>

Để biết máy chủ đang chạy đúng code nào, và quay lại bản cũ bằng cách chọn thẻ cũ. `latest` bị ghi đè nên không cho biết điều gì. Xem [Đưa lên máy chủ](/backend/dua-len-may-chu).
</details>

<details>
<summary>2. Có sao lưu mỗi đêm. Còn thiếu gì?</summary>

Khôi phục thử. Bản sao lưu chưa từng khôi phục thì chưa biết có dùng được không, và cũng chưa biết mất bao lâu. Ngoài ra, nó phải nằm ở nơi khác với máy chủ.
</details>

## Câu hỏi mở

Không có một đáp án đúng. Hãy nói rõ giả định và cái giá của lựa chọn.

1. Nhóm đang tranh luận dùng ORM hay viết SQL bằng tay cho dự án mới. Bạn hỏi gì trước khi chọn?
2. Bộ test chạy mất 15 phút nên mọi người bỏ qua. Bạn làm gì đầu tiên?
3. Một API chạy đúng trên máy bạn nhưng lỗi trên máy chủ. Trình bày các bước tìm nguyên nhân.
