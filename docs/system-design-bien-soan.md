# Biên soạn System Design

Quy ước riêng cho `content/system-design/`. Cú pháp chung ở [Viết bài](viet-bai.md). Bài mẫu: `content/system-design/cache.md`.

## Danh sách bài

| Giai đoạn (`stage`) | `group` | Bài, theo `order` |
|---|---|---|
| 0. Nền tảng | `foundation` | 0 `system-design-la-gi`, 1 `uoc-luong-tai`, 2 `mang-va-http`, 3 `thiet-ke-api`, 4 `bao-mat`, 5 `concurrency-va-io` |
| 1. Dữ liệu | `data` | 6 `database-va-index`, 7 `transaction-va-lock`, 8 `sql-va-nosql`, 9 `replication`, 10 `sharding`, 11 `cap-va-consistency` |
| 2. Mở rộng | `scaling` | 12 `mo-rong-he-thong`, 13 `load-balancer`, 14 `cache`, 15 `cdn-va-object-storage`, 16 `rate-limiting`, 17 `do-luong` |
| 3. Phân tán và tin cậy | `reliability` | 18 `message-queue`, 19 `idempotency-va-retry`, 20 `timeout-va-circuit-breaker`, 21 `outbox-va-saga`, 22 `distributed-lock`, 23 `microservices`, 24 `slo-va-giam-sat` |
| 4. Bài thiết kế | `case` | 25 `cach-lam-bai-thiet-ke`, 26 `dat-ve`, 27 `url-shortener`, 28 `news-feed`, 29 `chat`, 30 `thong-bao`, 31 `thanh-toan` |
| 5. Tổng hợp | `guide` | 32 `chon-giai-phap`, 33 `on-tap`, 34 `lo-trinh` |

## Khung bài khái niệm

`Vấn đề` → `Ý tưởng` → các mục giải thích cách hoạt động, đặt tên theo nội dung → `Đánh đổi` → `Khi nào dùng` → `Khi nào chưa cần` → `Trong thực tế` → `Tự kiểm tra` (ba câu, đáp án trong `<details>`).

## Khung bài thiết kế

`Yêu cầu` → `Ước lượng tải` → `API` → `Mô hình dữ liệu` → `Sơ đồ tổng thể` → các mục đi sâu → `Điểm nghẽn` → `Đánh đổi` → `Câu hỏi mở rộng`.

## Nguyên tắc

- Ví dụ xuyên suốt là **hệ thống đặt vé sự kiện**: 10.000 người giành 500 ghế lúc mở bán.
- Bắt đầu từ vấn đề, rồi mới tới công cụ. Mỗi giải pháp nói rõ cái giá phải trả và khi nào chưa cần.
- Không gắn với một ngôn ngữ hay framework. Dùng SQL, HTTP, lệnh Redis, cấu hình Nginx. Cần code ứng dụng thì viết đủ bốn ngôn ngữ như quy ước ở [Viết bài](viet-bai.md).
- Con số phải tính lại được hoặc ghi rõ là giả định.
