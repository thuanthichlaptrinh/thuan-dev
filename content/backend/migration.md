---
title: "Migration database"
seoTitle: "Database migration là gì? Đổi bảng an toàn khi hệ thống đang chạy"
description: "Mỗi thay đổi bảng là một file có số thứ tự, để mọi máy có cùng cấu trúc và đổi được bảng khi hệ thống đang chạy."
hint: "thay đổi bảng có lịch sử"
group: "data"
order: 24
stage: 1
---

## Khái niệm

**Migration** là một file ghi lại một thay đổi của cấu trúc database, như thêm bảng hoặc thêm cột. Các file được đánh số và lưu cùng với code.

**Công cụ migration** chạy những file chưa chạy, theo đúng thứ tự, rồi ghi nhớ file nào đã xong.

Nhờ vậy:

- Mọi máy có cùng cấu trúc database.
- Biết ai đổi gì, từ lúc nào.
- Tạo lại được một database trống chỉ bằng một lệnh.

Migration giống như Git, nhưng dành cho cấu trúc của database.

## Vấn đề thực tế

Bạn cần thêm cột `cancelled_at` cho bảng đơn. Bạn gõ `ALTER TABLE` trên máy mình, code chạy tốt, rồi push. Đồng nghiệp kéo code về và ứng dụng báo thiếu cột. Bạn nhắn cho họ câu lệnh. Đến lúc deploy thì không ai nhớ máy chủ thật đã chạy những câu nào.

Code có Git để biết ai đổi gì, khi nào. Cấu trúc database cũng cần điều đó.

## Cách giải quyết

Mỗi thay đổi là **một file có số thứ tự**, nằm cùng chỗ với code. Công cụ migration ghi vào một bảng trong chính database những file đã chạy. Mỗi lần chạy, nó so hai bên rồi thực hiện các file còn thiếu theo thứ tự.

```sequence
dev: Máy mới
tool: Công cụ migration
db: Database
dev -> tool: chạy migration
tool -> db: đã chạy tới đâu?
db --> tool: 001, 002
tool -> db: chạy 003, ghi vào lịch sử
tool --> dev: xong
caption: Máy nào cũng tự có đủ thay đổi, không ai phải nhắn câu lệnh cho ai.
```

Thư mục trông thế này:

```text
migrations/
  001_init.sql
  002_create_bookings.sql
  003_add_event_venue.sql
```

```sql
-- 002_create_bookings.sql
CREATE TABLE bookings (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES users (id)
);

CREATE TABLE booking_items (
    booking_id   BIGINT NOT NULL REFERENCES bookings (id),
    seat_id      BIGINT NOT NULL REFERENCES seats (id),
    price        BIGINT NOT NULL CHECK (price >= 0),
    cancelled_at TIMESTAMPTZ,
    PRIMARY KEY (booking_id, seat_id)
);

CREATE UNIQUE INDEX uq_booking_items_active_seat
    ON booking_items (seat_id) WHERE cancelled_at IS NULL;
```

Mỗi ngôn ngữ có công cụ riêng: Flyway và Liquibase cho Java, Prisma Migrate cho TypeScript, Alembic cho Python, Phinx hoặc Doctrine Migrations cho PHP. Một số framework, như Django và Laravel, có sẵn công cụ riêng. Quy tắc đặt tên khác nhau, ý tưởng thì giống.

## Không sửa file đã chạy

File đã chạy ở đâu đó thì coi như đã đóng. Sửa nó thì máy mới dựng lại có cấu trúc mới, còn máy cũ vẫn giữ cấu trúc cũ, và không ai biết.

| Tình huống | Làm gì |
|---|---|
| File mới chỉ chạy trên máy mình, chưa push | Sửa file, xóa database trên máy rồi chạy lại từ đầu |
| File đã lên nhánh chung hoặc máy chủ | Giữ nguyên, viết file mới để sửa tiếp |

Một số công cụ, như Flyway, lưu mã kiểm tra của từng file và từ chối chạy khi thấy file cũ bị sửa.

## Hai người cùng thêm file

An và Bình mỗi người một nhánh, cùng tạo file `005`. Gộp lại thì trùng số. Với công cụ xếp theo số, đổi một file sang số tiếp theo là xong.

Trường hợp khó thấy hơn: `006` gộp trước và đã chạy, `005` tới sau. Tùy công cụ, file đó bị từ chối, bị bỏ qua, hoặc vẫn chạy nhưng sai thứ tự. Đổi nó thành số mới nhất.

Alembic và Django thì khác: chúng nối các file bằng quan hệ phụ thuộc, không dựa vào số. Hai nhánh cùng thêm file thì phải gộp bằng `alembic merge` hoặc `makemigrations --merge`.

Nhóm đông người thường dùng thời gian làm số thứ tự, như `20261227_1030_add_event_venue.sql`, để ít trùng hơn.

## Khi một file bị lỗi giữa chừng

Với PostgreSQL, lệnh tạo hay sửa bảng nằm được trong transaction. File có hai câu `ALTER TABLE` mà câu sau lỗi thì câu trước cũng được hủy, miễn là công cụ chạy cả file trong một transaction.

**MySQL thì khác:** mỗi lệnh sửa bảng tự commit. Lỗi ở câu thứ hai để lại database ở trạng thái dở dang, phải dọn bằng tay. Vì vậy với MySQL, mỗi file chỉ nên có một thay đổi.

## Đổi bảng khi hệ thống đang chạy

Lúc deploy, bản cũ và bản mới của ứng dụng chạy song song vài phút. Database phải dùng được cho **cả hai**. Giả sử cần đổi cột `name` thành `title`:

```sql
ALTER TABLE events RENAME COLUMN name TO title;
```

Câu này chạy trong tích tắc, và cũng trong tích tắc đó mọi máy đang chạy bản cũ báo lỗi vì không còn cột `name`. Hãy chia thành nhiều lần deploy:

| Lần deploy | Database | Code |
|---|---|---|
| 1 | Thêm cột `title`, cho phép trống | Ghi cả hai cột, vẫn đọc `name` |
| 2 | Chép dữ liệu cũ từ `name` sang `title` | Đọc `title`, vẫn ghi cả hai |
| 3 | Bỏ `NOT NULL` ở `name`, đặt `NOT NULL` cho `title` | Chỉ còn dùng `title` |
| 4 | Xóa cột `name` | |

Ở lần 3, phải bỏ `NOT NULL` ở `name` **trước khi** bản mới lên. Quên nó thì mọi lần tạo sự kiện đều lỗi, vì bản mới không còn ghi `name`. Còn `NOT NULL` cho `title` thì đặt sau khi đã chép xong dữ liệu cũ.

Cách này gọi là **expand and contract**: mở rộng trước, chuyển dần, thu gọn sau. Nó dài dòng, đổi lại lúc nào cũng quay về được bản trước đó.

Thêm một cột cho phép trống, hoặc thêm một bảng mới, thì an toàn ngay trong một lần.

## Hai lệnh dễ làm treo hệ thống

**Tạo index trên bảng lớn.** `CREATE INDEX` thường chặn mọi lượt ghi cho tới khi xong. PostgreSQL có bản không chặn:

```sql
CREATE INDEX CONCURRENTLY ix_seats_status ON seats (status);
```

Để riêng câu này trong một file, vì nó không chạy được trong transaction. Hãy xem công cụ của bạn tắt transaction cho từng file bằng cách nào.

**`ALTER TABLE` lúc đang đông.** Nhiều lệnh sửa bảng chỉ cần khóa trong chốc lát, nhưng phải xếp hàng sau truy vấn đang chạy. Trong lúc nó chờ, mọi truy vấn tới sau cũng phải chờ theo. Đặt giới hạn để nó bỏ cuộc sớm, thay vì kéo cả hệ thống đứng lại:

```sql
BEGIN;
SET LOCAL lock_timeout = '3s';  -- chỉ có tác dụng trong transaction
ALTER TABLE events ADD COLUMN venue VARCHAR(200);
COMMIT;
```

## Đánh đổi

| Được | Mất |
|---|---|
| Mọi máy có cùng cấu trúc | Đổi một cột cũng phải viết file |
| Biết ai đổi gì, khi nào, vì sao | Số thứ tự có thể đụng nhau giữa các nhánh |
| Dựng lại database trống bằng một lệnh | Quay lại không dễ |

Về dòng cuối: nhiều công cụ có lệnh hoàn tác, nhưng xóa một cột rồi thêm lại không lấy lại được dữ liệu trong cột đó. Trước thay đổi lớn, hãy chắc chắn bản sao lưu khôi phục được.

## Khi nào dùng

- Mọi dự án có database quan hệ, ngay từ bảng đầu tiên.

## Khi nào chưa cần

- Dự án thử trong một buổi chiều, dữ liệu xóa lúc nào cũng được.
- Chép hàng triệu dòng dữ liệu. Viết một việc chạy nền, chép từng lô, đừng đặt trong file migration vì deploy sẽ phải chờ nó.

## Tự kiểm tra

<details>
<summary>1. Bạn phát hiện file 003 đã chạy trên máy chủ có một cột sai kiểu. Sửa 003 hay viết 004?</summary>

Viết 004 để đổi kiểu cột. Sửa 003 thì máy chủ vẫn giữ kiểu cũ vì file đó đã được đánh dấu là chạy rồi, còn máy mới dựng lại có kiểu mới.
</details>

<details>
<summary>2. Vì sao đổi tên cột trong một lần deploy lại gây lỗi, dù code mới đã dùng tên mới?</summary>

Vì các máy không đổi sang bản mới cùng một lúc. Trong vài phút đó, máy chạy bản cũ vẫn truy vấn tên cũ. Quay lại bản cũ khi có sự cố cũng hỏng theo.
</details>

<details>
<summary>3. Có nên để ORM tự sửa bảng cho khớp với code không?</summary>

Chỉ khi thử trên máy mình. Với dữ liệu thật, bạn cần biết chính xác câu lệnh nào sẽ chạy. Công cụ không phân biệt được "đổi tên cột" với "xóa cột cũ, thêm cột mới", và cách hiểu thứ hai làm mất dữ liệu.
</details>
