---
title: "Replication"
seoTitle: "Replication trong PostgreSQL: primary, replica, streaming, failover"
description: "Replication là gì, primary gửi WAL cho replica ra sao, đồng bộ và không đồng bộ khác nhau thế nào, và vì sao vẫn cần sao lưu."
hint: "primary, replica, độ trễ, failover"
group: "administration"
order: 33
stage: 5
---

## Khái niệm

**Replication** (nhân bản) là giữ nhiều bản sao của cùng một dữ liệu trên nhiều server, và liên tục cập nhật các bản sao đó.

Mỗi server có một vai trò:

| Vai trò | Làm gì |
|---|---|
| **Primary** (máy chính) | Nhận mọi lệnh ghi |
| **Replica** (bản sao) | Nhận thay đổi từ primary, chỉ cho đọc |

Tài liệu PostgreSQL gọi replica là **standby**. Có replica để làm hai việc:

- **Thay thế.** Primary hỏng thì đưa một replica lên làm primary.
- **Chia tải đọc.** Các truy vấn nặng, như báo cáo, chạy trên replica.

```flow
app: Ứng dụng (client) @ 0,0.6
pri*: Primary (database) @ 1.4,0 | nhận lệnh ghi
rep: Replica (database) @ 1.4,1.2 | chỉ cho đọc
app -> pri: ghi
app -> rep: đọc
pri.bottom --> rep.top
caption: Mọi lệnh ghi đi vào primary, rồi primary gửi thay đổi sang replica.
```

## Primary gửi gì cho replica

Primary gửi **WAL**, nhật ký ghi mọi thay đổi, đã học ở bài [MVCC và WAL](/co-so-du-lieu/mvcc-va-wal). Replica nhận nhật ký rồi làm lại đúng những thay đổi đó.

Cách gửi liên tục qua mạng, thay đổi tới đâu gửi tới đó, gọi là **streaming replication**. Nó chép nguyên cả server: mọi database, mọi bảng. Hai bên phải dùng cùng phiên bản chính của PostgreSQL.

Muốn chép vài bảng, hoặc chép giữa hai phiên bản khác nhau, thì có **logical replication**. Bài này không đi vào phần đó.

## Dựng thử trên một máy

Các lệnh dưới đây chạy trên máy Mac cài PostgreSQL bằng Homebrew. Chúng tạo hai server riêng ở cổng 5571 và 5572, không đụng tới server bạn đang dùng. Hãy chạy trong một thư mục trống.

Tạo primary, và một role được phép chép dữ liệu:

```bash
initdb -D primary -U postgres
pg_ctl -D primary -o "-p 5571" -l primary.log start
psql -p 5571 -U postgres -c "CREATE ROLE sao_chep WITH REPLICATION LOGIN;"
```

Chép toàn bộ primary thành replica, rồi bật nó lên:

```bash
pg_basebackup -p 5571 -U sao_chep -D replica -R
pg_ctl -D replica -o "-p 5572" -l replica.log start
```

`-R` làm hai việc: tạo file `standby.signal` để server biết nó là replica, và ghi sẵn địa chỉ của primary vào cấu hình.

Hỏi primary xem ai đang chép từ nó, bằng `psql -p 5571 -U postgres`:

```sql skip
SELECT state, sync_state FROM pg_stat_replication;
```

```text
   state   | sync_state
-----------+------------
 streaming | async
(1 row)
```

Tạo database và nạp dữ liệu mẫu vào primary. Replica cũng sẽ có theo:

```bash
createdb -p 5571 -U postgres cua_hang
psql -p 5571 -U postgres -d cua_hang -f cua-hang.sql
```

Sửa trên primary:

```sql skip
UPDATE products SET stock = 19 WHERE id = 1;
```

Đọc trên replica, cổng 5572:

```sql skip
SELECT id, name, stock FROM products WHERE id = 1;
```

```text
 id |      name      | stock
----+----------------+-------
  1 | Điện thoại Sao |    19
(1 row)
```

Ghi vào replica thì bị từ chối:

```sql skip
UPDATE products SET stock = 18 WHERE id = 1;
```

```text
ERROR:  cannot execute UPDATE in a read-only transaction
```

Đây là bản để học trên một máy. Trên server thật, role chép dữ liệu phải có mật khẩu và chỉ được vào từ địa chỉ của replica.

## Không đồng bộ và đồng bộ

Khi bạn `COMMIT` trên primary, nó có chờ replica không?

| | Không đồng bộ (async) | Đồng bộ (sync) |
|---|---|---|
| `COMMIT` chờ | Chỉ primary | Cả replica ghi WAL xuống đĩa |
| Tốc độ ghi | Nhanh hơn | Chậm hơn, thêm một lượt đi về qua mạng |
| Primary hỏng | Có thể mất vài thay đổi cuối | Không mất thay đổi đã commit |
| Replica hỏng | Không ảnh hưởng | `COMMIT` phải chờ |

Mặc định là không đồng bộ, như cột `sync_state` ở trên. Muốn đồng bộ thì khai báo replica trong `synchronous_standby_names`.

Dòng cuối của bảng cần để ý: chỉ có một replica đồng bộ mà nó dừng, mọi lệnh ghi sẽ đứng im. Vì vậy người ta thường dùng ít nhất hai replica khi chọn đồng bộ.

## Độ trễ: đọc thấy dữ liệu cũ

**Replication lag** (độ trễ) là khoảng thời gian từ lúc primary commit tới lúc replica có thay đổi đó. Thường rất ngắn, nhưng tăng lên khi mạng chậm hoặc replica quá tải.

```sequence
app: Ứng dụng
pri: Primary
rep: Replica
app -> pri: sửa stock thành 10
pri --> app: COMMIT
app -> rep: đọc stock
rep --> app: 19, số cũ
pri -> rep: gửi WAL
warn app: Vừa sửa xong mà đọc ra số cũ
caption: Lệnh đọc tới replica trước khi thay đổi kịp tới.
```

Chọn đồng bộ cũng chưa hết chuyện này. Ở mức mặc định, `COMMIT` chờ replica ghi nhật ký xuống đĩa, chưa chờ nó làm lại thay đổi.

Cách xử lý đơn giản nhất: những gì người dùng vừa ghi thì đọc từ primary. Báo cáo, thống kê và tìm kiếm thì đọc từ replica. Xem thêm ở bài [Replication](/system-design/replication) của System Design.

## Failover: đổi máy chính

**Failover** là đưa một replica lên làm primary khi primary cũ hỏng. Với hai server ở trên, tắt primary rồi nâng replica lên:

```bash
pg_ctl -D primary stop
pg_ctl -D replica promote
```

Sau lệnh `promote`, server ở cổng 5572 nhận được lệnh ghi. Còn ba việc phải lo:

- **Ứng dụng phải nối sang máy mới.**
- **Primary cũ không được chạy lại như cũ.** Nếu cả hai cùng nhận lệnh ghi, dữ liệu sẽ tách thành hai nhánh. Tình trạng này gọi là **split brain**.
- **Có thể mất vài thay đổi cuối**, nếu dùng không đồng bộ.

PostgreSQL không tự failover. Việc theo dõi và tự chuyển cần công cụ bên ngoài như Patroni, hoặc dịch vụ database của cloud.

Thử xong thì tắt server còn lại bằng `pg_ctl -D replica stop`.

## Replication không thay được sao lưu

Replica chép **mọi** thay đổi, kể cả thay đổi sai. Chạy `DELETE FROM order_items;` trên primary, rồi đếm trên replica:

```sql skip
SELECT COUNT(*) FROM order_items;
```

```text
 count
-------
     0
(1 row)
```

| Sự cố | Replica cứu được | Sao lưu cứu được |
|---|---|---|
| Hỏng máy primary | Có, nhanh | Có, chậm hơn |
| Xóa nhầm dữ liệu | Không | Có |

Hai thứ này cần đi cùng nhau. Cách sao lưu có ở bài [Sao lưu và khôi phục](/co-so-du-lieu/sao-luu).

## Ghi nhớ

- Ghi vào primary, replica nhận WAL và chỉ cho đọc.
- Không đồng bộ thì nhanh nhưng có thể mất vài thay đổi cuối. Đồng bộ thì ngược lại.
- Đọc từ replica có thể thấy dữ liệu cũ.
- Có replica vẫn phải sao lưu.

## Tự kiểm tra

<details>
<summary>1. Khách vừa đổi địa chỉ xong, tải lại trang thì thấy địa chỉ cũ. Vì sao, và sửa thế nào?</summary>

Trang đọc từ replica khi thay đổi chưa tới nơi. Với dữ liệu người dùng vừa sửa, đọc từ primary.
</details>

<details>
<summary>2. Thêm hai replica có giúp primary ghi nhanh hơn không?</summary>

Không. Mọi lệnh ghi vẫn vào một primary. Replica chỉ chia bớt lệnh đọc.
</details>

<details>
<summary>3. Có người chạy nhầm `DROP TABLE orders` trên primary. Lấy lại từ replica được không?</summary>

Không. Lệnh đó tới replica gần như ngay lập tức, bảng cũng mất ở đó. Phải khôi phục từ bản sao lưu.
</details>
