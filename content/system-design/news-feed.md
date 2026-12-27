---
title: "News feed"
seoTitle: "Thiết kế news feed: fan-out khi ghi hay khi đọc"
description: "Dựng bảng tin từ bài của những người đang theo dõi, đủ nhanh cho cả người thường lẫn người có hàng triệu follower."
hint: "một bài, triệu người xem"
group: "case"
order: 28
stage: 4
---

## Yêu cầu

**Chức năng**

- Đăng bài gồm chữ và ảnh.
- Theo dõi và bỏ theo dõi người khác.
- Xem bảng tin: bài của những người mình theo dõi, mới nhất trước, cuộn xuống để xem tiếp.

**Phi chức năng**

- Mở bảng tin phải nhanh, vì đây là việc người dùng làm nhiều nhất.
- Bài mới được phép hiện trễ vài giây tới vài phút.
- Bài đã đăng không được mất.

**Bỏ qua:** xếp hạng theo sở thích, bình luận, thích, quảng cáo.

## Ước lượng tải

Giả định 1 triệu người dùng mỗi ngày. Mỗi người mở hoặc cuộn bảng tin 10 lần, cứ 10 người thì 1 người đăng một bài, và mỗi người có trung bình 200 người theo dõi.

| Việc | Cách tính | Kết quả |
|---|---|---|
| Đọc bảng tin | 10 triệu / 86.400 | khoảng 116 request/giây |
| Cao điểm, giả định gấp 5 | 116 × 5 | khoảng 580 request/giây |
| Đăng bài | 100.000 / 86.400 | khoảng 1,2 bài/giây |
| Đưa bài tới từng người theo dõi | 100.000 × 200 / 86.400 | khoảng 230 lượt ghi/giây |

Đọc nhiều gấp 100 lần đăng bài. Vậy đáng bỏ công lúc ghi để lúc đọc được nhẹ. Nhưng con số 200 chỉ là trung bình: một người nổi tiếng có 5 triệu follower đăng một bài là 5 triệu lượt ghi. Đây là chỗ khó của đề này.

## API

| Method | Đường dẫn | Việc |
|---|---|---|
| POST | `/api/posts` | Đăng bài |
| PUT | `/api/follows/77` | Theo dõi người 77 |
| DELETE | `/api/follows/77` | Bỏ theo dõi |
| GET | `/api/feed?limit=20&cursor=...` | Xem bảng tin |

Bảng tin phải phân trang bằng cursor, không dùng số trang. Bài mới liên tục chen lên đầu, nên "trang 2" tính theo vị trí sẽ lặp lại bài vừa xem. Xem [Thiết kế API](/system-design/thiet-ke-api).

Ảnh không đi qua API này. Client tải ảnh lên thẳng object storage rồi gửi kèm địa chỉ, xem [CDN và object storage](/system-design/cdn-va-object-storage).

## Mô hình dữ liệu

```sql
CREATE TABLE posts (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    author_id  BIGINT      NOT NULL REFERENCES users (id),
    body       TEXT        NOT NULL,
    image_url  TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_posts_author ON posts (author_id, created_at DESC);

CREATE TABLE follows (
    follower_id BIGINT NOT NULL REFERENCES users (id),
    followee_id BIGINT NOT NULL REFERENCES users (id),
    PRIMARY KEY (follower_id, followee_id)
);
CREATE INDEX idx_follows_followee ON follows (followee_id);
```

Bảng `follows` được hỏi theo hai chiều: "tôi theo dõi ai" và "ai theo dõi tôi", nên cần hai index.

## Sơ đồ tổng thể

```flow
user: Ứng dụng khách (client) @ 0,0.5
api: API (service) @ 1,0.5
db: PostgreSQL (database) @ 2,0 | bài và follow
queue: Hàng đợi (queue) @ 2,1 | bài mới
fan*: Phát bài (worker) @ 3,1
feed*: Redis (cache) @ 1,2 | bảng tin sẵn
user -> api
api -> db
api --> queue
queue --> fan
api -> feed
fan.bottom --> feed.right: thêm mã bài
caption: Lúc đăng, worker đặt mã bài vào bảng tin của từng người theo dõi. Lúc đọc chỉ cần lấy một danh sách có sẵn.
```

Bấm qua từng bước để xem một bài viết đi tới bảng tin của follower theo từng cách:

```simulation
news-feed
```

## Dựng bảng tin lúc đọc hay lúc ghi

**Lúc đọc (fan-out on read, hay pull).** Không chuẩn bị gì trước. Ai mở bảng tin thì đi gom bài của những người họ theo dõi:

```sql
SELECT p.*
FROM posts p
JOIN follows f ON f.followee_id = p.author_id
WHERE f.follower_id = 42
ORDER BY p.created_at DESC, p.id DESC
LIMIT 20;
```

Một câu lệnh, dữ liệu luôn mới. Nhưng người theo dõi 1.000 tài khoản thì database phải xem bài của cả 1.000 tài khoản rồi trộn lại, và việc này lặp lại ở mỗi lần mở.

**Lúc ghi (fan-out on write, hay push).** Mỗi người có sẵn một danh sách mã bài trong Redis. Có bài mới thì thêm vào danh sách của từng follower. Lúc đọc chỉ lấy 20 mã đầu.

| | Lúc đọc | Lúc ghi |
|---|---|---|
| Mở bảng tin | Chậm dần theo số người theo dõi | Nhanh và đều |
| Đăng bài | Một lượt ghi | Bằng số follower |
| Bộ nhớ | Không tốn thêm | Mỗi người một danh sách |
| Người lâu không vào | Không tốn gì | Vẫn mất công chuẩn bị |
| Yếu nhất khi | Đọc nhiều | Người đăng có rất nhiều follower |

### Kết hợp cả hai

Giả định hệ thống ghi được 50.000 lượt mỗi giây vào Redis. Một bài của người có 5 triệu follower mất 5.000.000 / 50.000 = 100 giây, và trong lúc đó bài của mọi người khác phải chờ.

Cách thường dùng là chia hai loại tác giả:

- **Người thường:** phát bài lúc ghi.
- **Người có rất nhiều follower,** ví dụ trên 100.000: không phát. Lúc ai đó mở bảng tin, lấy thêm bài mới của vài người nổi tiếng mà họ theo dõi rồi trộn vào.

Mỗi người thường chỉ theo dõi một số ít tài khoản lớn, nên phần gom thêm lúc đọc vẫn nhẹ. Bài của tài khoản lớn lại được rất nhiều người đọc chung, nên rất hợp để [cache](/system-design/cache).

## Danh sách trong Redis

Mỗi người có một sorted set. Điểm số là thời điểm đăng, tính bằng mili giây. Giá trị là mã bài.

```bash
ZADD feed:42 1799586000000 9001            # thêm bài 9001
ZREMRANGEBYRANK feed:42 0 -501             # chỉ giữ 500 bài mới nhất
ZRANGE feed:42 +inf -inf BYSCORE REV LIMIT 0 20            # trang đầu
ZRANGE feed:42 (1799586000000 -inf BYSCORE REV LIMIT 0 20  # trang sau
```

Chỉ lưu **mã bài**, không lưu nội dung. Nhờ vậy sửa một bài không phải sửa ở hàng triệu danh sách. Nội dung lấy theo lô từ cache bài viết, thiếu mới hỏi database.

Bộ nhớ: 1 triệu người × 500 bài × 16 byte (8 byte mã, 8 byte điểm) = 8 GB dữ liệu thô. Redis cần thêm phần quản lý nên thực tế tốn gấp vài lần. Muốn tiết kiệm thì chỉ giữ danh sách của người có vào trong 30 ngày gần đây.

Danh sách này là bản sao, dựng lại được từ `posts` và `follows`. Mất Redis thì chậm chứ không mất bài.

```sequence
author: Người đăng
api: API
db: PostgreSQL
worker: Worker phát bài
redis: Redis
author -> api: đăng bài
api -> db: lưu bài
db --> api: mã 9001
api --> author: 201, xong
note api,worker: Từ đây trở đi người đăng không phải chờ
worker -> db: ai theo dõi?
worker -> redis: ZADD theo lô
caption: Người đăng chỉ chờ lưu bài. Việc phát tới từng follower chạy phía sau.
```

Worker có thể chết giữa chừng và làm lại từ đầu. `ZADD` với cùng mã bài không tạo bản trùng, nên làm lại vô hại, đúng tinh thần [idempotency](/system-design/idempotency-va-retry).

## Xóa bài và bỏ theo dõi

Tìm và gỡ mã bài khỏi hàng triệu danh sách rất tốn. Cách rẻ hơn là **lọc lúc đọc**: lấy mã, nạp nội dung, bỏ những bài đã xóa hoặc của người không còn theo dõi. Vì lọc xong có thể thiếu, nên lấy dư ra, ví dụ 30 mã để trả về 20 bài.

## Điểm nghẽn

- **Tài khoản nằm sát ngưỡng "nhiều follower"** vẫn tạo ra đợt ghi lớn. Chia việc phát thành nhiều lô nhỏ trong [hàng đợi](/system-design/message-queue), để bài của người khác chen vào giữa được.
- **Người mới hoặc lâu không vào** chưa có danh sách. Dựng tạm bằng câu SQL ở trên, rồi cất lại.
- **Bài đang nóng** bị đọc dồn vào một key. Cache thêm một bản ngay trong bộ nhớ ứng dụng vài giây.
- **Bảng `posts` lớn dần.** Đọc nhiều thì thêm bản sao trước, xem [Replication](/system-design/replication). Khi một máy không chứa nổi mới tính tới [sharding](/system-design/sharding) theo `author_id`.

## Đánh đổi

| Chọn | Được | Mất |
|---|---|---|
| Phát lúc ghi | Mở bảng tin nhanh và ổn định | Tốn bộ nhớ, ghi nhiều hơn |
| Trộn thêm bài của người nổi tiếng | Không có đợt ghi khổng lồ | Hai đường xử lý, code phức tạp hơn |
| Phát qua hàng đợi | Đăng bài không phải chờ | Bài tới follower trễ một chút, xem [Consistency](/system-design/cap-va-consistency) |
| Lọc bài xóa lúc đọc | Xóa rất nhanh | Phải lấy dư, có lúc trang ngắn hơn dự kiến |

## Câu hỏi mở rộng

<details>
<summary>1. Người dùng vừa đăng bài xong, mở bảng tin không thấy bài của mình. Sửa thế nào?</summary>

Đừng trông vào việc phát bài. Lúc trả bảng tin, lấy thêm bài mới nhất của chính người đó từ database chính rồi trộn vào. Cách khác là để client tự chèn bài vừa đăng lên đầu.
</details>

<details>
<summary>2. Hệ thống mới có 5.000 người dùng thì nên bắt đầu bằng cách nào?</summary>

Câu SQL gom lúc đọc, kèm index `(author_id, created_at DESC)`. Không cần Redis hay worker. Đo thấy chậm rồi mới chuyển.
</details>

<details>
<summary>3. Muốn xếp hạng theo mức độ quan tâm thay vì thời gian thì thay đổi gì?</summary>

Danh sách trong Redis trở thành tập ứng viên. Lúc đọc, lấy vài trăm mã, chấm điểm rồi mới chọn 20 bài. Phân trang khó hơn vì điểm thay đổi liên tục, nên thường chốt thứ tự cho cả phiên xem.
</details>
