---
title: "Lộ trình"
seoTitle: "Lộ trình học backend 9 giai đoạn, từ số 0 tới system design"
description: "Chín giai đoạn học backend: lập trình, database, API, cache và queue, bảo mật, kiến trúc, DevOps, hiệu năng, system design. Có dự án và mốc thời gian."
hint: "thứ tự học, từ số 0 tới system design"
group: "guide"
order: 92
stage: 9
---

**Mới bắt đầu?** Bỏ qua trang này, đọc [Backend là gì](/backend/backend-lam-gi) trước. Bài đó không cần biết lập trình. Đọc xong giai đoạn 1 rồi quay lại đây để xem chặng đường phía trước.

Mục có link là có bài trên web này. Mục không có link thì học từ tài liệu của ngôn ngữ hoặc công cụ đó, xem [Học thêm ở đâu](#học-thêm-ở-đâu).

Bạn dùng PHP? Xem thêm [Lộ trình PHP và Laravel](/backend/lo-trinh-php).

## Tổng quan

| Giai đoạn | Học xong bạn làm được | Thời gian |
|---|---|---|
| 1. Nền tảng lập trình | Viết được chương trình, hiểu một request đi đâu | 0 đến 2 tháng |
| 2. Database | Thiết kế bảng và viết truy vấn đúng | 1 đến 2 tháng |
| 3. Xây dựng API | API có đăng nhập, phân quyền và test | 2 đến 3 tháng |
| 4. Cache và queue | Giảm tải database, đẩy việc chậm ra chạy nền | Theo dự án |
| 5. Bảo mật | Chặn những cách tấn công hay gặp | Theo dự án |
| 6. Kiến trúc và clean code | Sửa một chỗ không làm hỏng chỗ khác | Theo dự án |
| 7. DevOps cơ bản | Tự đưa ứng dụng lên máy chủ | Theo dự án |
| 8. Tối ưu hiệu năng | Tìm đúng chỗ chậm rồi mới sửa | Theo dự án |
| 9. System design nâng cao | Thiết kế một hệ thống và bảo vệ được lựa chọn | Học lâu dài |

Ba giai đoạn đầu nên học theo thứ tự. Từ giai đoạn 4, dự án của bạn vướng gì thì học cái đó trước.

## Chọn một ngôn ngữ

Chọn **một** và theo tới cùng. Đang đi làm với ngôn ngữ nào thì chọn luôn ngôn ngữ đó.

| Ngôn ngữ | Framework | ORM |
|---|---|---|
| Java | Spring Boot | JPA / Hibernate |
| C# | ASP.NET Core | Entity Framework |
| PHP | Laravel | Eloquent |
| JavaScript, TypeScript | Express.js hoặc NestJS | Prisma |
| Python | FastAPI hoặc Django | SQLAlchemy hoặc Django ORM |

Ví dụ trên web có Java, TypeScript, Python và PHP, chưa có C#.

## Các giai đoạn

Xong giai đoạn nào thì trả lời [Câu hỏi ôn tập](/backend/on-tap) của giai đoạn đó. Gặp lỗi lạ thì tra [Lỗi hay gặp](/backend/loi-hay-gap).

### Giai đoạn 1: Nền tảng lập trình

Đọc bốn bài lý thuyết này trước, theo thứ tự. Không cần biết lập trình.

- [ ] [Backend là gì](/backend/backend-lam-gi)
- [ ] [HTTP là gì](/backend/http-la-gi): request, response, mã 200, 400, 401, 403, 404, 500
- [ ] [API là gì](/backend/api-la-gi): REST và JSON
- [ ] [Lập trình cần biết gì](/backend/lap-trinh-can-biet): biến, hàm, danh sách, OOP, xử lý lỗi

Rồi học ngôn ngữ đã chọn, từ [tài liệu của ngôn ngữ đó](#học-thêm-ở-đâu):

- [ ] Biến, kiểu dữ liệu, điều kiện, vòng lặp, hàm
- [ ] List, Set, Map
- [ ] OOP: đóng gói, kế thừa, đa hình, trừu tượng, interface
- [ ] Xử lý lỗi bằng exception
- [ ] Cách xử lý danh sách: Stream API (Java), LINQ (C#), `map` và `filter`

**Đạt khi:** bạn tự viết được chương trình thêm, xem, sửa, xóa một danh sách, và kể lại được bằng lời chuyện gì xảy ra khi bấm một nút trên web.

### Giai đoạn 2: Database

**Lý thuyết và SQL cơ bản**

- [ ] [Database là gì](/backend/database-la-gi): bảng, khóa, quan hệ 1-1, 1-n, n-n, ràng buộc, index, transaction, ACID
- [ ] [SQL cơ bản](/backend/sql-co-ban): `SELECT`, `WHERE`, `JOIN`, `GROUP BY`, `HAVING`, `INSERT`, `UPDATE`, `DELETE`

**Thiết kế database**

- [ ] [Thiết kế bảng](/backend/thiet-ke-bang): khóa ngoại, ràng buộc
- [ ] [Chuẩn hóa dữ liệu](/backend/chuan-hoa): 1NF, 2NF, 3NF
- [ ] [Migration](/backend/migration): lưu lại mọi thay đổi của bảng

**ORM**

- [ ] [ORM và lỗi N+1](/backend/orm-va-n-cong-1)

**Khi đã viết SQL quen tay**

- [ ] [SQL cần biết](/backend/sql-can-biet): các lỗi hay gặp
- [ ] [Index](/system-design/database-va-index) và [Transaction](/system-design/transaction-va-lock) chi tiết hơn

Dùng PostgreSQL, MySQL hay SQL Server đều được. Ví dụ trên web viết cho PostgreSQL.

**Đạt khi:** bạn thiết kế được bảng cho một cửa hàng nhỏ, viết được truy vấn có `JOIN`, và database tự từ chối dữ liệu sai.

### Giai đoạn 3: Xây dựng API

Từ đây dùng framework của ngôn ngữ đã chọn.

**REST API**

- [ ] [Thiết kế API](/system-design/thiet-ke-api): `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, header, body
- [ ] [Routing và middleware](/backend/routing-va-middleware)
- [ ] [Kiểm tra đầu vào và xử lý lỗi](/backend/kiem-tra-dau-vao)
- [ ] [Test với database thật](/backend/test-voi-database-that)
- [ ] Muốn hiểu framework làm gì phía sau: [Viết server không cần framework](/backend/server-khong-framework)

**Đăng nhập và phân quyền**

- [ ] [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen): session, quyền sở hữu
- [ ] [JWT, refresh token và OAuth2](/backend/jwt-va-oauth2)
- [ ] [Vai trò và quyền](/backend/vai-tro-va-quyen): role, permission

**Dự án nhỏ**, chọn một: API cho blog, hệ thống bán hàng, quản lý người dùng, chat đơn giản.

**Đạt khi:** API có đăng nhập, người này không xem được dữ liệu của người kia, và có test cho cả lúc đúng lẫn lúc sai.

### Giai đoạn 4: Cache và queue

**Cache với Redis**

- [ ] [Redis cần biết](/backend/redis-can-biet): kiểu dữ liệu, TTL, eviction
- [ ] [Cache](/system-design/cache): cache-aside, xóa cache khi dữ liệu đổi
- [ ] [Lưu session ở Redis](/system-design/mo-rong-he-thong#stateless-điều-kiện-để-scale-ngang)
- [ ] [Rate limiting](/system-design/rate-limiting)

**Message queue**

- [ ] [Message queue](/system-design/message-queue): producer, consumer, và [queue khác log ở đâu](/system-design/message-queue#queue-và-log)
- [ ] [Dead letter queue](/system-design/message-queue#message-hỏng)
- [ ] [RabbitMQ và Kafka](/backend/rabbitmq-va-kafka): exchange, topic, và cách chọn

Học RabbitMQ trước là đủ cho phần lớn dự án. Kafka để khi cần đọc lại luồng sự kiện.

**Việc chạy nền**

- [ ] Gửi email, xử lý đơn hàng, gửi thông báo qua queue. Xem [Hệ thống thông báo](/system-design/thong-bao)

**Đạt khi:** tắt Redis thì API vẫn trả dữ liệu đúng, và tắt worker rồi bật lại không làm mất email nào.

### Giai đoạn 5: Bảo mật

- [ ] [Băm mật khẩu](/system-design/bao-mat#lưu-mật-khẩu) bằng bcrypt hoặc Argon2
- [ ] [CSRF](/backend/cookie-va-cors#vì-sao-có-csrf)
- [ ] [CORS](/backend/cookie-va-cors#cors-và-preflight)
- [ ] [XSS và SQL injection](/system-design/bao-mat#dữ-liệu-gửi-lên)
- [ ] [Rate limit](/system-design/rate-limiting) cho trang đăng nhập
- [ ] [HTTPS](/backend/dua-len-may-chu#https-qua-reverse-proxy)
- [ ] [Access token và refresh token](/backend/jwt-va-oauth2), và [để token ở đâu](/system-design/bao-mat#để-token-ở-đâu)

**Đạt khi:** bạn thử tấn công chính dự án của mình theo từng mục trên và đều bị chặn.

### Giai đoạn 6: Kiến trúc và clean code

- [ ] [Tổ chức code](/backend/to-chuc-code): service layer, repository pattern, dependency injection
- [ ] [MVC và Clean Architecture](/backend/mvc-va-clean-architecture)
- [ ] [SOLID](/design-pattern/nen-tang#5-solid)
- [ ] [Các design pattern hay dùng](/design-pattern/lo-trinh)
- [ ] [Microservices](/system-design/microservices), mức cơ bản

**Đạt khi:** quy tắc nghiệp vụ test được mà không cần bật server hay database.

### Giai đoạn 7: DevOps cơ bản

- [ ] [Linux cần biết](/backend/linux-can-biet): file, quyền, tiến trình, cổng, SSH
- [ ] [Docker](/backend/dua-len-may-chu#dockerfile-nhiều-bước) và [Docker Compose](/backend/dua-len-may-chu#compose-cho-ứng-dụng-cùng-database)
- [ ] [Nginx và HTTPS](/backend/dua-len-may-chu#https-qua-reverse-proxy) trên một VPS
- [ ] [CI/CD](/backend/dua-len-may-chu#ci-test-trước-build-sau)
- [ ] [Cấu hình và log](/backend/cau-hinh-va-log), [giám sát](/system-design/slo-va-giam-sat)

**Đạt khi:** push code thì test tự chạy, và bạn quay lại được bản cũ trong vài phút.

### Giai đoạn 8: Tối ưu hiệu năng

Đo trước, sửa sau. Xem [Đo lường và load test](/system-design/do-luong).

- [ ] [Index và tối ưu truy vấn](/system-design/database-va-index)
- [ ] [Lazy và eager loading](/backend/orm-va-n-cong-1)
- [ ] [Phân trang](/system-design/thiet-ke-api#phân-trang)
- [ ] [Load balancing](/system-design/load-balancer)
- [ ] [Scale dọc và scale ngang](/system-design/mo-rong-he-thong)

**Đạt khi:** có số đo trước và sau cho từng thay đổi.

### Giai đoạn 9: System design nâng cao

- [ ] [Cách làm bài thiết kế](/system-design/cach-lam-bai-thiet-ke)
- [ ] [CAP và các mức nhất quán](/system-design/cap-va-consistency)
- [ ] [Rút gọn link](/system-design/url-shortener)
- [ ] [News feed](/system-design/news-feed) như Facebook
- [ ] [Ứng dụng chat](/system-design/chat)
- [ ] Bán hàng online: ghép [Đặt vé](/system-design/dat-ve) với [Thanh toán](/system-design/thanh-toan)

Học kỹ hơn theo [lộ trình System Design](/system-design/lo-trinh).

**Đạt khi:** trong 45 phút, bạn đi từ yêu cầu tới sơ đồ và nói được cái giá của từng lựa chọn.

## Mất bao lâu

Nếu học đều và nghiêm túc:

| Mức | Thời gian | Thường làm được |
|---|---|---|
| Intern | 4 đến 6 tháng | CRUD có database |
| Junior | 8 đến 12 tháng | API có đăng nhập, phân quyền, test |
| Middle | 1,5 đến 2 năm | Redis, queue, Docker, tự đưa lên máy chủ |
| Senior | 3 đến 5 năm | Mở rộng và thiết kế hệ thống |

Đây là ước lượng, không phải điều kiện. Hãy xem mốc "Đạt khi" hơn là xem lịch.

## Làm một dự án lớn

Một dự án đi tới cùng dạy bạn nhiều hơn mười dự án dở. Chọn một:

- Website bán điện thoại
- Hệ thống học trực tuyến
- Chat thời gian thực

Rồi thêm dần theo thứ tự này:

1. API và database
2. Đăng nhập, phân quyền
3. Redis
4. Queue
5. Docker
6. Đưa lên máy chủ thật

## Học thêm ở đâu

- Ngôn ngữ: [Java](https://dev.java/learn/), [TypeScript](https://www.typescriptlang.org/docs/handbook/intro.html), [Python](https://docs.python.org/3/tutorial/), [PHP](https://www.php.net/manual/en/langref.php).
- [Pro Git](https://git-scm.com/book/en/v2): ba chương đầu là đủ dùng.
- [The Missing Semester](https://missing.csail.mit.edu/): dòng lệnh và công cụ hằng ngày.
- [PostgreSQL Exercises](https://pgexercises.com/): luyện SQL trên trình duyệt.
- [Use The Index, Luke](https://use-the-index-luke.com): index giải thích kỹ.
- [OWASP Cheat Sheet](https://cheatsheetseries.owasp.org/): cách làm đúng cho từng vấn đề bảo mật.
