---
title: "Redis cần biết"
seoTitle: "Redis là gì? Năm kiểu dữ liệu, TTL và khi nào mất dữ liệu"
description: "Redis là kho dữ liệu nằm trong RAM. Bài này giải thích key, năm kiểu dữ liệu, hẹn giờ tự xóa và khi nào dữ liệu có thể mất."
hint: "key, kiểu dữ liệu, hẹn giờ xóa"
group: "data"
order: 40
stage: 3
---

## Khái niệm

**Redis** là một chương trình lưu dữ liệu trong **RAM**, tức bộ nhớ tạm của máy, nên đọc và ghi rất nhanh.

Redis chạy riêng, tách khỏi ứng dụng. Backend gửi lệnh tới nó qua mạng, giống như với database. Redis thường đứng **cạnh** database chứ không thay thế:

- **Database** giữ dữ liệu gốc, không được mất: tài khoản, bài viết, đơn hàng.
- **Redis** giữ dữ liệu cần đọc nhanh, sống ngắn, mất thì làm lại được: phiên đăng nhập, mã xác nhận, bản sao của dữ liệu hay đọc.

```flow
web: Trình duyệt (client) @ 0,0.5
app: Backend (service) @ 1,0.5
redis*: Redis (cache) @ 2,0 | nhanh, tạm thời
db: Database (database) @ 2,1 | gốc, lâu dài
web -> app: mở trang
app -> redis: ai đăng nhập?
app -> db: đọc bài viết
caption: Backend dùng cả hai. Dữ liệu gốc luôn nằm ở database.
```

Giữ bản sao của dữ liệu hay đọc gọi là **cache**. Cách làm có bài riêng: [Cache](/system-design/cache).

## Key và value

Redis lưu dữ liệu theo từng cặp:

- **Key** (khóa) là tên, dùng để tìm lại.
- **Value** (giá trị) là dữ liệu nằm dưới tên đó.

Muốn đọc thì đưa đúng key. Redis không có bảng và cột như database.

Key thường đặt theo dạng `loại:mã`, ví dụ `user:7` hay `post:42`. Cần chi tiết hơn thì nối thêm: `post:42:likes`. Nhìn tên là biết đó là gì, của ai.

## Năm kiểu dữ liệu

Value có nhiều kiểu. Năm kiểu hay dùng nhất:

| Kiểu | Là gì | Ví dụ |
|---|---|---|
| **String** | Một giá trị duy nhất: chữ hoặc số | Mã xác nhận, số lượt xem |
| **Hash** | Nhiều mục có tên trong cùng một key | Thông tin một người dùng: tên, vai trò |
| **List** | Dãy có thứ tự, thêm và lấy ở hai đầu | Các email chờ gửi |
| **Set** | Tập hợp không có phần tử trùng | Những người đã thích một bài viết |
| **Sorted set** | Như set, mỗi phần tử kèm điểm và luôn được xếp theo điểm | Bài viết nhiều lượt xem nhất |

Mới học thì bắt đầu với string và hash.

## TTL: hẹn giờ tự xóa

**TTL** (time to live) là thời gian sống của một key. Hết giờ, Redis tự xóa key đó. Ví dụ mã xác nhận có TTL 5 phút thì sau 5 phút không dùng được nữa.

Key không có TTL sẽ nằm lại tới khi có người xóa. Quên đặt TTL ở nhiều chỗ thì bộ nhớ đầy dần.

## Eviction: khi bộ nhớ đầy

**Eviction** là việc Redis tự bỏ bớt key để lấy chỗ. Hai cấu hình quyết định chuyện này:

- `maxmemory`: Redis được dùng tối đa bao nhiêu RAM. Trên máy 64-bit, mặc định là **không giới hạn**.
- `maxmemory-policy`: chạm mức đó thì làm gì.

| Giá trị của `maxmemory-policy` | Khi đầy thì | Hợp với |
|---|---|---|
| `noeviction` (mặc định) | Từ chối ghi thêm, vẫn cho đọc | Dữ liệu không muốn tự mất |
| `allkeys-lru` | Bỏ key lâu không ai dùng tới | Redis chỉ làm cache |

TTL là hẹn giờ do **bạn** đặt. Eviction là Redis **tự chọn** key để bỏ khi thiếu chỗ.

## Khởi động lại thì có mất dữ liệu không

RAM mất điện là trống. Vì vậy Redis định kỳ **chụp toàn bộ dữ liệu ra ổ đĩa**, và nạp lại bản chụp đó khi khởi động. Việc này được bật sẵn.

Máy chết đột ngột thì mất những gì ghi **sau bản chụp cuối**. Đó có thể là vài phút, hoặc gần một giờ khi có ít thay đổi. Đây là lý do dữ liệu gốc phải nằm ở database.

## Session là gì

**Session** (phiên) là phần ghi nhớ rằng một người đã đăng nhập. Đăng nhập xong, trình duyệt giữ một mã ngẫu nhiên, còn máy chủ giữ thông tin ứng với mã đó.

Redis hợp để giữ phần này: TTL lo việc hết hạn, [nhiều máy chủ](/system-design/mo-rong-he-thong) hỏi chung được một chỗ, và lỡ mất thì người dùng chỉ phải đăng nhập lại. Cách làm từng bước ở bài [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen).

## Ví dụ

`redis-cli` là công cụ gõ lệnh trực tiếp vào Redis. Bốn lệnh dưới đây lưu một phiên đăng nhập bằng hash, đặt TTL 30 phút, rồi đọc lại mã người dùng và số giây còn lại:

```bash
HSET session:9f2c userId 7 role member
EXPIRE session:9f2c 1800
HGET session:9f2c userId
TTL session:9f2c
```

Lệnh `TTL` trả về `-1` nghĩa là key không có hạn. Dùng nó để tìm chỗ quên hẹn giờ.

Đoạn tiếp theo cộng lượt xem cho hai bài viết bằng sorted set, rồi lấy mười bài đứng đầu:

```bash
ZINCRBY posts:hot 2 post:42
ZINCRBY posts:hot 5 post:7
ZRANGE posts:hot 0 9 REV WITHSCORES
```

## Khi nào dùng

- Phiên đăng nhập, mã xác nhận, cache.
- Đếm và xếp hạng, ví dụ [giới hạn số lượt gọi](/system-design/rate-limiting).

**Chưa cần** khi:

- Trang ít người dùng. Lưu phiên trong một bảng của database là đủ.
- Dữ liệu không được phép mất, như tài khoản và tiền.

## Khi đã quen

Phần này dành cho lúc bạn tự chạy Redis cho hệ thống thật.

| Được | Mất |
|---|---|
| Đọc và ghi rất nhanh | RAM có hạn và đắt hơn ổ đĩa |
| Nhiều máy chủ dùng chung được | Thêm một chương trình phải trông coi |

**Lệnh đừng gõ trên máy thật.** Redis chạy các lệnh lần lượt, nên một lệnh chạy lâu bắt mọi người khác chờ.

| Lệnh | Vì sao nguy hiểm | Thay bằng |
|---|---|---|
| `KEYS *` | Duyệt mọi key trong một lần | `SCAN`, duyệt từng ít một |
| `FLUSHALL` | Xóa sạch, không hỏi lại | Xóa đúng key cần xóa |
| `MONITOR` | In ra mọi lệnh, làm Redis chậm hẳn | `SLOWLOG GET`, chỉ xem lệnh chậm |

**Hai cách lưu ra ổ đĩa.** RDB là bản chụp theo chu kỳ đã nói ở trên. AOF ghi nối từng thay đổi vào file, mặc định tắt. Bật AOF thì khi máy chết chỉ mất khoảng 1 giây dữ liệu. Dữ liệu quan trọng thì [tài liệu Redis](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/) khuyên bật cả hai. Redis đang có dữ liệu thì bật bằng `CONFIG SET appendonly yes` lúc nó đang chạy, chờ ghi xong rồi mới sửa file cấu hình. Chỉ sửa file rồi khởi động lại có thể mất dữ liệu.

**Tách Redis cho phiên và cho cache.** Để chung với `allkeys-lru`, lúc đầy Redis có thể bỏ cả phiên, và người dùng bỗng dưng bị đăng xuất.

**`SET` xóa luôn TTL cũ.** Ghi đè mà không kèm hạn mới thì key sống mãi. Thêm `EX` để đặt hạn mới, hoặc `KEEPTTL` để giữ hạn cũ.

## Tự kiểm tra

<details>
<summary>1. TTL khác eviction ở chỗ nào?</summary>

TTL là hạn do bạn đặt cho từng key, hết giờ thì key bị xóa. Eviction là Redis tự chọn key để bỏ khi chạm mức bộ nhớ tối đa.
</details>

<details>
<summary>2. Có nên chỉ lưu tài khoản người dùng ở Redis cho nhanh không?</summary>

Không. Máy chết đột ngột thì những gì vừa ghi có thể mất. Tài khoản phải nằm ở database, Redis chỉ giữ thứ làm lại được.
</details>

<details>
<summary>3. Muốn lưu danh sách người đã thích bài viết, không ai bị tính hai lần. Dùng kiểu nào?</summary>

Set, vì nó không chứa phần tử trùng. Thêm cùng một người lần nữa thì tập hợp không đổi.
</details>
