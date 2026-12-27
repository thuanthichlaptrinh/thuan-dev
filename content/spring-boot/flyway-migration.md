---
title: "Migration với Flyway"
seoTitle: "Flyway trong Spring Boot: quản lý thay đổi database an toàn"
description: "Mỗi thay đổi bảng là một file SQL có số thứ tự, để mọi máy có cùng cấu trúc và đổi được bảng khi hệ thống đang chạy."
hint: "thay đổi bảng có lịch sử"
group: "spring"
order: 2
stage: 0
---

## Vấn đề

Bạn cần thêm cột `cancelled_at` cho bảng đơn. Bạn gõ `ALTER TABLE` trên máy mình, code chạy tốt, rồi push. Đồng nghiệp kéo code về và ứng dụng báo thiếu cột. Bạn nhắn cho họ câu lệnh. Đến lúc deploy thì không ai nhớ máy chủ thật đã chạy những câu nào.

Code có Git để biết ai đổi gì, khi nào. Cấu trúc database cũng cần điều đó.

## Ý tưởng

Mỗi thay đổi là **một file SQL có số thứ tự**, nằm cùng chỗ với code. **Flyway** ghi vào một bảng trong chính database những file đã chạy. Mỗi lần ứng dụng khởi động, nó so hai bên và chạy các file còn thiếu theo thứ tự.

```sequence
app: Ứng dụng
fly: Flyway
db: Database
app -> fly: khởi động
fly -> db: đã chạy tới đâu?
db --> fly: V1, V2
fly -> db: chạy V3, ghi vào lịch sử
fly --> app: xong, nhận request
caption: Máy nào khởi động ứng dụng cũng tự có đủ thay đổi, không ai phải nhắn cho ai.
```

## Bắt đầu

Trong Spring Boot 4, thêm `spring-boot-starter-flyway` và `flyway-database-postgresql`. Các file nằm ở `src/main/resources/db/migration`:

```text
V1__init.sql
V2__create_bookings.sql
V3__add_event_venue.sql
```

Tên gồm chữ `V`, số thứ tự, **hai** dấu gạch dưới, rồi mô tả. Viết một dấu gạch dưới thì Flyway lặng lẽ bỏ qua file đó, không báo lỗi.

```sql
-- V2__create_bookings.sql
CREATE TABLE bookings (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      BIGINT NOT NULL,
    seat_id      BIGINT NOT NULL REFERENCES seats (id),
    cancelled_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_bookings_active_seat
    ON bookings (seat_id) WHERE cancelled_at IS NULL;
```

Khi đã có Flyway, đừng để Hibernate tự sửa bảng nữa. Cho nó kiểm tra thôi:

```text
spring.jpa.hibernate.ddl-auto=validate
```

Với `validate`, ứng dụng không khởi động nếu entity cần một cột mà bảng không có. Quên viết migration là biết ngay.

## Không sửa file đã chạy

Flyway lưu mã kiểm tra (checksum) của từng file. Sửa `V1__init.sql` sau khi nó đã chạy ở đâu đó thì lần khởi động sau báo lỗi:

> Migration checksum mismatch for migration version 1

Flyway chặn là đúng: file đã nói khác với thứ đang có trong database. Cách xử lý tùy tình huống:

| Tình huống | Làm gì |
|---|---|
| File mới chỉ chạy trên máy mình, chưa push | Sửa file, xóa database trên máy rồi chạy lại từ đầu |
| File đã lên nhánh chung hoặc máy chủ | Trả file về như cũ, viết file mới để sửa tiếp |

Tin nhắn lỗi có gợi ý chạy `repair`. Lệnh đó cập nhật checksum trong bảng lịch sử, **không** chạy lại SQL. Dùng nó chỉ để hết báo lỗi thì mỗi máy sẽ có một cấu trúc khác nhau.

## Hai người cùng thêm file

An và Bình mỗi người một nhánh, cùng tạo `V5`. Gộp lại, Flyway dừng ngay với `Found more than one migration with version 5`. Đổi một file thành `V6` là xong.

Trường hợp khó thấy hơn: nhánh có `V6` gộp trước và đã chạy, `V5` tới sau. Flyway thấy một file cũ hơn chưa được chạy và từ chối khởi động. Đổi `V5` thành số mới nhất.

Nhóm đông người thường dùng thời gian làm số thứ tự, như `V20261227_1030__add_event_venue.sql`, để ít trùng hơn.

## Khi một file bị lỗi giữa chừng

Với PostgreSQL, Flyway chạy mỗi file trong một transaction, và lệnh tạo hay sửa bảng cũng hủy được. File có hai câu `ALTER TABLE` mà câu sau lỗi thì câu trước cũng không còn. Sửa file rồi chạy lại là được.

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
| 3 | | Chỉ còn dùng `title` |
| 4 | Xóa cột `name` | |

Cách này gọi là **expand and contract**: mở rộng trước, chuyển dần, thu gọn sau. Nó dài dòng, đổi lại lúc nào cũng quay về được bản trước đó.

Thêm một cột cho phép trống, hoặc thêm một bảng mới, thì an toàn ngay trong một lần.

## Hai lệnh dễ làm treo hệ thống

**Tạo index trên bảng lớn.** `CREATE INDEX` thường chặn mọi lượt ghi cho tới khi xong. PostgreSQL có bản không chặn:

```sql
-- V7__index_seats_status.sql
CREATE INDEX CONCURRENTLY ix_seats_status ON seats (status);
```

Để riêng câu này trong một file, vì nó không chạy được trong transaction. Còn một bẫy nữa: mặc định Flyway giữ khóa của nó bằng một transaction đang mở, mà `CONCURRENTLY` lại chờ các transaction khác kết thúc. Hai bên chờ nhau và **ứng dụng treo khi khởi động**, không báo lỗi gì. Thêm dòng này để tránh:

```text
spring.flyway.postgresql.transactional-lock=false
```

**`ALTER TABLE` lúc đang đông.** Nhiều lệnh sửa bảng chỉ cần khóa trong chốc lát, nhưng phải xếp hàng sau truy vấn đang chạy. Trong lúc nó chờ, mọi truy vấn tới sau cũng phải chờ theo. Đặt giới hạn để nó bỏ cuộc sớm, thay vì kéo cả hệ thống đứng lại:

```sql
SET LOCAL lock_timeout = '3s';
ALTER TABLE events ADD COLUMN venue VARCHAR(200);
```

## Đánh đổi

| Được | Mất |
|---|---|
| Mọi máy có cùng cấu trúc | Đổi một cột cũng phải viết file |
| Biết ai đổi gì, khi nào, vì sao | Số thứ tự có thể đụng nhau giữa các nhánh |
| Dựng lại database trống bằng một lệnh | Không có nút quay lại: phải viết file mới để sửa |

Về dòng cuối: ngay cả khi có lệnh hoàn tác, xóa một cột rồi thêm lại cũng không lấy lại được dữ liệu trong cột đó. Vì vậy trước thay đổi lớn, hãy chắc chắn bản sao lưu khôi phục được.

## Khi nào dùng

- Mọi dự án có database quan hệ, ngay từ bảng đầu tiên. Thêm vào sau vẫn được nhưng mất công hơn.

## Khi nào chưa cần

- Dự án thử trong một buổi chiều, dữ liệu xóa lúc nào cũng được.
- Chép hàng triệu dòng dữ liệu. Đừng đặt trong file migration, vì ứng dụng sẽ không khởi động cho tới khi chép xong. Viết một việc chạy nền, chép từng lô.

## Trong thực tế

- **Nhiều instance cùng khởi động** không chạy trùng: Flyway dùng khóa trong database để chỉ một máy chạy, các máy khác chờ.
- **Liquibase** làm việc tương tự, mô tả thay đổi bằng XML, YAML hoặc SQL.
- **Prisma Migrate**, **Alembic** và **Laravel migrations** cùng ý tưởng, và đều có bảng lịch sử riêng.

## Tự kiểm tra

<details>
<summary>1. Bạn phát hiện `V3` đã chạy trên máy chủ có một cột sai kiểu. Sửa `V3` hay viết `V4`?</summary>

Viết `V4` để đổi kiểu cột. Sửa `V3` thì máy chủ báo lệch checksum và không khởi động. Ép cho qua thì máy chủ vẫn giữ kiểu cũ, còn máy mới dựng lại có kiểu mới.
</details>

<details>
<summary>2. Vì sao đổi tên cột trong một lần deploy lại gây lỗi, dù code mới đã dùng tên mới?</summary>

Vì các máy không đổi sang bản mới cùng một lúc. Trong vài phút đó, máy chạy bản cũ vẫn truy vấn tên cũ. Quay lại bản cũ khi có sự cố cũng hỏng theo.
</details>

<details>
<summary>3. Vì sao nên dùng `ddl-auto=validate` thay vì `none`?</summary>

`none` không kiểm tra gì, nên thiếu cột chỉ lộ ra khi có người gọi tới truy vấn đó. `validate` so entity với bảng lúc khởi động, sai là biết trước khi nhận request.
</details>
