---
title: "Lộ trình PHP và Laravel"
seoTitle: "Lộ trình học backend PHP và Laravel từ số 0"
description: "Sáu giai đoạn học backend với PHP: PHP thuần, SQL và PDO, Laravel, Redis và queue, DevOps, system design. Kèm kế hoạch sáu tháng."
hint: "từ PHP thuần tới Laravel và hệ thống lớn"
group: "guide"
order: 93
stage: 9
---

Bản này dành cho người dùng PHP, đi cùng [lộ trình backend chung](/backend/lo-trinh). Mục có link là có bài trên web, các mục còn lại xem [tài liệu PHP](https://www.php.net/manual/en/) và [tài liệu Laravel](https://laravel.com/docs).

## Kế hoạch sáu tháng

| Tháng | Học |
|---|---|
| 1 | PHP thuần, OOP, SQL |
| 2 | PDO, tự viết một API không dùng framework |
| 3 và 4 | Laravel: API, Eloquent, đăng nhập |
| 5 | Redis, queue, Docker |
| 6 | Một dự án lớn, đưa lên máy chủ thật |

System design học tiếp sau đó, trong lúc đi làm.

## Giai đoạn 1: PHP thuần

Khoảng 1 đến 2 tháng.

**Phần lõi**

- [ ] Biến, hằng, kiểu dữ liệu, hàm, phạm vi biến
- [ ] Mảng: dùng nhiều nhất trong PHP
- [ ] `include` và `require`
- [ ] Xử lý form và file
- [ ] Session và [cookie](/backend/cookie-va-cors#cookie-đi-qua-header)

**OOP**

- [ ] Class, object, constructor, destructor
- [ ] `public`, `protected`, `private`, `static`
- [ ] [Interface và abstract class](/design-pattern/nen-tang#interface-và-abstract-class)
- [ ] Trait, namespace
- [ ] Autoload bằng Composer

OOP chưa vững thì học Laravel sẽ chỉ là chép theo mẫu.

**Web**

- [ ] [HTTP](/backend/http-la-gi), request, response, mã trạng thái
- [ ] [REST API và JSON](/backend/api-la-gi)
- [ ] [CORS](/backend/cookie-va-cors)

## Giai đoạn 2: Database và SQL

Khoảng 1 đến 2 tháng, với MySQL hoặc PostgreSQL.

- [ ] [Database là gì](/backend/database-la-gi)
- [ ] [SQL cơ bản](/backend/sql-co-ban): `SELECT`, `WHERE`, `JOIN`, `GROUP BY`
- [ ] [Thiết kế bảng](/backend/thiet-ke-bang)
- [ ] [Index](/system-design/database-va-index)
- [ ] [Transaction và ACID](/system-design/transaction-va-lock)
- [ ] PDO: prepared statement, truyền tham số để [tránh SQL injection](/backend/sql-can-biet#truy-vấn-tham-số-hóa)

**Dự án:** một API nhỏ bằng PHP thuần. Xem [Viết server không cần framework](/backend/server-khong-framework).

## Giai đoạn 3: Laravel

Khoảng 2 đến 4 tháng.

- [ ] Routing: `web.php`, `api.php`, `apiResource`. Bản Laravel mới cần chạy `php artisan install:api` để có `api.php`
- [ ] MVC: model, view, controller
- [ ] Eloquent: quan hệ 1-1, 1-n, n-n, scope, accessor, mutator, `whereIn`, `whereJsonContains`
- [ ] [Lỗi N+1](/backend/orm-va-n-cong-1) và cách tránh bằng `with()`
- [ ] Laravel migrations. Xem [Migration](/backend/migration)
- [ ] Validation: Form Request, rule tự viết. Xem [Kiểm tra đầu vào](/backend/kiem-tra-dau-vao)
- [ ] [Middleware](/backend/routing-va-middleware): đăng nhập, [vai trò](/backend/vai-tro-va-quyen), tự viết
- [ ] API Resource và Resource Collection
- [ ] Test bằng Pest hoặc PHPUnit

**Đăng nhập trong Laravel**

| Cách | Dùng khi |
|---|---|
| Session có sẵn | Web cùng tên miền với API |
| Sanctum | SPA của chính bạn, hoặc app di động cần token |
| Passport | Bên khác cần đăng nhập qua hệ thống của bạn, theo OAuth2 |
| JWT | Có lý do cụ thể. Laravel không có sẵn, phải cài thư viện |

Xem [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen) và [JWT, OAuth2](/backend/jwt-va-oauth2) để hiểu phần bên dưới.

## Giai đoạn 4: Backend nâng cao

- [ ] [Redis](/backend/redis-can-biet) và [cache](/system-design/cache): cache-aside, TTL, xóa cache, lưu session
- [ ] Queue và Job: gửi email, xử lý đơn, xử lý ảnh. Xem [Message queue](/system-design/message-queue)
- [ ] Event và Listener, [Observer](/design-pattern/observer)
- [ ] Bảo mật: [băm mật khẩu](/system-design/bao-mat#lưu-mật-khẩu), [CSRF](/backend/cookie-va-cors#vì-sao-có-csrf), [XSS và SQL injection](/system-design/bao-mat#dữ-liệu-gửi-lên), [rate limit](/system-design/rate-limiting), HTTPS
- [ ] Kiến trúc: [service layer, repository, dependency injection](/backend/to-chuc-code), [SOLID](/design-pattern/nen-tang#5-solid)

Queue của Laravel chạy được ngay với database hoặc Redis. RabbitMQ cần cài thêm thư viện, nên để khi thật sự cần.

## Giai đoạn 5: DevOps cơ bản

- [ ] [Linux cần biết](/backend/linux-can-biet)
- [ ] [Docker, Docker Compose, Nginx, CI/CD](/backend/dua-len-may-chu)
- [ ] Đưa lên một VPS: PHP-FPM sau Nginx, chạy worker cho queue
- [ ] [Cấu hình và log](/backend/cau-hinh-va-log)

## Giai đoạn 6: System design

- [ ] [Chiến lược cache](/system-design/cache#khi-dữ-liệu-gốc-thay-đổi)
- [ ] [Mở rộng hệ thống](/system-design/mo-rong-he-thong)
- [ ] [Microservices](/system-design/microservices)
- [ ] Hệ thống dựa trên sự kiện: [Outbox và saga](/system-design/outbox-va-saga)
- [ ] Thiết kế [Ứng dụng chat](/system-design/chat)
- [ ] Thiết kế bán hàng online: [Đặt vé](/system-design/dat-ve) và [Thanh toán](/system-design/thanh-toan)

## Dự án nên làm

Xếp từ dễ tới khó. Làm kỹ một dự án thay vì làm dở cả năm.

1. API cho blog
2. Quản lý nhân viên
3. Hệ thống đặt chỗ
4. Bán hàng online
5. Chat thời gian thực
