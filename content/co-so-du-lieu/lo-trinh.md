---
title: "Lộ trình"
seoTitle: "Lộ trình học cơ sở dữ liệu từ số 0 với PostgreSQL"
description: "Bảy giai đoạn học cơ sở dữ liệu với PostgreSQL trong 6 đến 7 tháng: SQL, thiết kế, tối ưu, transaction, vận hành, NoSQL. Có mốc kiểm tra."
hint: "bảy giai đoạn, có mốc kiểm tra"
group: "guide"
order: 45
stage: 7
---

Lộ trình này dành cho người bắt đầu từ gần số 0. Học 8 đến 10 giờ mỗi tuần thì mất khoảng 6 đến 7 tháng.

**Dùng PostgreSQL từ đầu tới cuối.** Nó miễn phí, bám sát chuẩn SQL và có tài liệu rất tốt. Khi đã vững, chuyển sang MySQL hay SQL Server khá nhanh.

## Tổng quan

| Giai đoạn | Thời gian | Trọng tâm |
|---|---|---|
| 1. Nền tảng và SQL cơ bản | 3 đến 4 tuần | Truy vấn được dữ liệu |
| 2. Thiết kế CSDL | 3 đến 4 tuần | Biến nghiệp vụ thành bảng |
| 3. SQL nâng cao | 3 đến 4 tuần | Phân tích, báo cáo |
| 4. Index và tối ưu | 4 tuần | Hiểu vì sao truy vấn chậm |
| 5. Transaction và đồng thời | 3 tuần | Dữ liệu đúng khi nhiều người dùng |
| 6. Vận hành và bảo mật | 3 tuần | Chạy được trong thực tế |
| 7. NoSQL và phân tán | 4 đến 6 tuần | Mở rộng, chọn đúng công cụ |

Học theo thứ tự. Mỗi giai đoạn có mốc **Đạt khi**: làm được thì đi tiếp, chưa được thì ở lại thêm. Xong giai đoạn nào thì trả lời [câu hỏi ôn tập](/co-so-du-lieu/on-tap) của giai đoạn đó.

Bạn học để làm backend và cần đi nhanh? Học giai đoạn 1 và 2, đọc bài [Index và B-tree](/co-so-du-lieu/index-b-tree) và [Transaction và ACID](/co-so-du-lieu/transaction-va-acid), rồi quay lại [lộ trình Backend](/backend/lo-trinh). Phần còn lại học dần khi dự án cần.

## Giai đoạn 1: Nền tảng và SQL cơ bản

**Khái niệm**

- [ ] [Cơ sở dữ liệu là gì](/co-so-du-lieu/co-so-du-lieu-la-gi)
- [ ] [Mô hình quan hệ](/co-so-du-lieu/mo-hinh-quan-he): khóa chính, khóa ngoại, ràng buộc
- [ ] [Cài PostgreSQL và dữ liệu mẫu](/co-so-du-lieu/cai-dat-postgresql)

**Truy vấn**

- [ ] [Truy vấn một bảng](/co-so-du-lieu/truy-van-mot-bang): `SELECT`, `WHERE`, `ORDER BY`
- [ ] [Kiểu dữ liệu và NULL](/co-so-du-lieu/kieu-du-lieu-va-null)
- [ ] [JOIN: nối bảng](/co-so-du-lieu/join): các loại `JOIN`
- [ ] [Gom nhóm](/co-so-du-lieu/gom-nhom): `GROUP BY`, `HAVING`
- [ ] [Subquery](/co-so-du-lieu/subquery)

**Thay đổi dữ liệu**

- [ ] [Tạo và sửa bảng](/co-so-du-lieu/tao-va-sua-bang): `CREATE TABLE`, `ALTER TABLE`
- [ ] [Thêm, sửa, xóa dữ liệu](/co-so-du-lieu/them-sua-xoa): `INSERT`, `UPDATE`, `DELETE`

**Đạt khi:** bạn tự viết được truy vấn nối 3 đến 4 bảng có gom nhóm, và giải thích được `WHERE` khác `HAVING` ở đâu.

## Giai đoạn 2: Thiết kế CSDL

- [ ] [Mô hình ERD](/co-so-du-lieu/mo-hinh-erd): thực thể, liên kết, quan hệ 1-1, 1-n, n-n
- [ ] [Phụ thuộc hàm](/co-so-du-lieu/phu-thuoc-ham)
- [ ] [Chuẩn hóa](/co-so-du-lieu/chuan-hoa): 1NF, 2NF, 3NF, BCNF
- [ ] [Phi chuẩn hóa](/co-so-du-lieu/phi-chuan-hoa): khi nào nên, và cái giá phải trả
- [ ] [Thiết kế CSDL cửa hàng online](/co-so-du-lieu/thiet-ke-cua-hang)

**Đạt khi:** bạn thiết kế được CSDL cho một cửa hàng online và giải thích được lý do tách từng bảng.

## Giai đoạn 3: SQL nâng cao

- [ ] [CTE và CTE đệ quy](/co-so-du-lieu/cte)
- [ ] [Window function](/co-so-du-lieu/window-function): `ROW_NUMBER`, `RANK`, `LAG`, `SUM() OVER`
- [ ] [View và materialized view](/co-so-du-lieu/view)
- [ ] [Function và trigger](/co-so-du-lieu/function-va-trigger)
- [ ] [JSONB](/co-so-du-lieu/jsonb)

**Đạt khi:** bạn viết được truy vấn top 3 sản phẩm mỗi danh mục và doanh thu lũy kế theo tháng.

## Giai đoạn 4: Index và tối ưu

- [ ] [Dữ liệu nằm trên đĩa thế nào](/co-so-du-lieu/luu-tren-dia): page, heap
- [ ] [Index và B-tree](/co-so-du-lieu/index-b-tree)
- [ ] [Composite, covering, partial index](/co-so-du-lieu/cac-loai-index), và chi phí khi ghi
- [ ] [Đọc EXPLAIN ANALYZE](/co-so-du-lieu/doc-explain)
- [ ] [Các kiểu join và lỗi N+1](/co-so-du-lieu/kieu-join-va-n-cong-1): nested loop, hash, merge

**Đạt khi:** bạn tạo bảng vài triệu dòng, tìm một truy vấn chậm, làm nó nhanh lên và giải thích được vì sao.

## Giai đoạn 5: Transaction và đồng thời

- [ ] [Transaction và ACID](/co-so-du-lieu/transaction-va-acid)
- [ ] [Các mức cô lập](/co-so-du-lieu/muc-co-lap): dirty read, phantom read, lost update
- [ ] [Lock và deadlock](/co-so-du-lieu/lock-va-deadlock)
- [ ] [MVCC và WAL](/co-so-du-lieu/mvcc-va-wal)

**Đạt khi:** bạn mở hai cửa sổ `psql`, tự tái hiện lost update và deadlock, rồi sửa được cả hai.

## Giai đoạn 6: Vận hành và bảo mật

- [ ] [Sao lưu và khôi phục](/co-so-du-lieu/sao-luu), và thử khôi phục thật
- [ ] [Migration](/backend/migration): lưu lại mọi thay đổi của bảng
- [ ] [Connection pool và giám sát](/co-so-du-lieu/ket-noi-va-giam-sat)
- [ ] [Phân quyền và bảo mật](/co-so-du-lieu/phan-quyen-va-bao-mat): quyền, SQL injection, mã hóa
- [ ] [Replication](/co-so-du-lieu/replication)
- [ ] [Partition](/co-so-du-lieu/partition)

**Đạt khi:** bạn xóa hẳn một database thử nghiệm và khôi phục lại được từ bản sao lưu.

## Giai đoạn 7: NoSQL và phân tán

**Các loại NoSQL**

- [ ] [NoSQL là gì](/co-so-du-lieu/nosql-la-gi)
- [ ] [Redis](/co-so-du-lieu/redis): key-value
- [ ] [MongoDB](/co-so-du-lieu/mongodb): document
- [ ] [Cassandra](/co-so-du-lieu/cassandra): wide-column
- [ ] [Neo4j](/co-so-du-lieu/neo4j): graph

**Phân tán và phân tích**

- [ ] [Sharding và CAP](/co-so-du-lieu/sharding-va-cap): eventual consistency
- [ ] [OLTP và OLAP](/co-so-du-lieu/oltp-va-olap)
- [ ] [Chọn database nào](/co-so-du-lieu/chon-database)

Bốn loại NoSQL chỉ cần đọc để hiểu ý tưởng. Dự án dùng loại nào thì học sâu loại đó.

**Đạt khi:** với một bài toán cụ thể, bạn lập luận được nên chọn loại nào, kể cả khi câu trả lời vẫn là PostgreSQL.

## Cách học

- **Gõ lại từng câu SQL**, đừng chỉ đọc. Đoán kết quả trước rồi mới chạy.
- **Cố tình làm sai:** bỏ `WHERE`, đổi `LEFT JOIN` thành `JOIN`, xem kết quả khác gì. Hỏng thì nạp lại `cua-hang.sql`.
- **Tự thiết kế một thứ quen thuộc** sau giai đoạn 2: thư viện, phòng khám, giải bóng đá.

## Học thêm ở đâu

- [Tài liệu PostgreSQL](https://www.postgresql.org/docs/current/tutorial.html): phần Tutorial ngắn và dễ đọc.
- [PostgreSQL Exercises](https://pgexercises.com/): luyện SQL trên trình duyệt, hợp với giai đoạn 1 và 3.
- [Use The Index, Luke](https://use-the-index-luke.com): sách miễn phí về index, hợp với giai đoạn 4.
- **Designing Data-Intensive Applications** của Martin Kleppmann: đọc ở giai đoạn 7.
