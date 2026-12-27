---
title: "Lỗi hay gặp"
seoTitle: "Lỗi hay gặp khi dùng SQL và PostgreSQL, cách tìm nguyên nhân"
description: "Tra từ thông báo lỗi hoặc triệu chứng ra bài cần đọc, và cách tìm nguyên nhân khi truy vấn ra kết quả sai."
hint: "tra từ lỗi ra bài cần đọc"
group: "guide"
order: 43
stage: 7
---

## 1. Tìm bài theo lỗi

| Bạn đang gặp | Xem xét |
|---|---|
| Không biết khi nào cần database, khi nào Excel là đủ | [Cơ sở dữ liệu là gì](/co-so-du-lieu/co-so-du-lieu-la-gi) |
| `psql` báo `connection refused` hoặc `role does not exist` | [Cài PostgreSQL và dữ liệu mẫu](/co-so-du-lieu/cai-dat-postgresql) |
| Kết quả đổi thứ tự sau mỗi lần chạy | [Truy vấn một bảng](/co-so-du-lieu/truy-van-mot-bang) |
| Lọc `= NULL` mà không ra dòng nào | [Kiểu dữ liệu và NULL](/co-so-du-lieu/kieu-du-lieu-va-null) |
| Cộng tiền bị lẻ, ra số như 0.30000000000000004 | [Kiểu dữ liệu và NULL](/co-so-du-lieu/kieu-du-lieu-va-null) |
| Nối bảng xong bị mất dòng, hoặc thừa dòng | [JOIN: nối bảng](/co-so-du-lieu/join) |
| `must appear in the GROUP BY clause` | [Gom nhóm](/co-so-du-lieu/gom-nhom) |
| `NOT IN` không trả về dòng nào | [Subquery](/co-so-du-lieu/subquery) |
| Thêm cột `NOT NULL` thì báo `contains null values` | [Tạo và sửa bảng](/co-so-du-lieu/tao-va-sua-bang) |
| Lỡ `UPDATE` hoặc `DELETE` quên `WHERE` | [Thêm, sửa, xóa dữ liệu](/co-so-du-lieu/them-sua-xoa) |
| Không biết đặt khóa ngoại ở bảng nào | [Mô hình ERD](/co-so-du-lieu/mo-hinh-erd) |
| Không biết một cột nên nằm ở bảng nào | [Phụ thuộc hàm](/co-so-du-lieu/phu-thuoc-ham) |
| Sửa thông tin một chỗ, chỗ khác vẫn còn số cũ | [Chuẩn hóa](/co-so-du-lieu/chuan-hoa) |
| Tổng tiền lưu sẵn không khớp với các dòng của đơn | [Phi chuẩn hóa](/co-so-du-lieu/phi-chuan-hoa) |
| Có yêu cầu bằng lời, không biết bắt đầu tạo bảng từ đâu | [Thiết kế CSDL cửa hàng online](/co-so-du-lieu/thiet-ke-cua-hang) |
| Truy vấn lồng nhiều tầng, đọc không hiểu | [CTE và CTE đệ quy](/co-so-du-lieu/cte) |
| Cần lấy top 3 của mỗi nhóm, `LIMIT` không làm được | [Window function](/co-so-du-lieu/window-function) |
| Báo cáo bị treo mỗi lần làm mới số liệu | [View và materialized view](/co-so-du-lieu/view) |
| Dữ liệu tự đổi mà không thấy trong code | [Function và trigger](/co-so-du-lieu/function-va-trigger) |
| `operator does not exist: jsonb > integer` | [JSONB](/co-so-du-lieu/jsonb) |
| Muốn biết một bảng chiếm bao nhiêu chỗ trên đĩa | [Dữ liệu nằm trên đĩa thế nào](/co-so-du-lieu/luu-tren-dia) |
| Tìm theo một cột rất chậm khi bảng lớn | [Index và B-tree](/co-so-du-lieu/index-b-tree) |
| Đã có index mà database vẫn đọc cả bảng | [Index và B-tree](/co-so-du-lieu/index-b-tree) |
| Lọc hai cột cùng lúc, không biết xếp cột nào trước trong index | [Composite, covering, partial index](/co-so-du-lieu/cac-loai-index) |
| Thêm nhiều index xong thì ghi dữ liệu chậm hẳn | [Composite, covering, partial index](/co-so-du-lieu/cac-loai-index) |
| Truy vấn chậm mà không biết chậm ở bước nào | [Đọc EXPLAIN ANALYZE](/co-so-du-lieu/doc-explain) |
| Một trang sinh ra hàng chục câu SQL giống nhau | [Các kiểu join và lỗi N+1](/co-so-du-lieu/kieu-join-va-n-cong-1) |
| `current transaction is aborted`, câu nào cũng bị từ chối | [Transaction và ACID](/co-so-du-lieu/transaction-va-acid) |
| `could not serialize access` | [Các mức cô lập](/co-so-du-lieu/muc-co-lap) |
| `deadlock detected`, hoặc câu `UPDATE` đứng im mãi | [Lock và deadlock](/co-so-du-lieu/lock-va-deadlock) |
| Bảng ít dòng mà file cứ to dần | [MVCC và WAL](/co-so-du-lieu/mvcc-va-wal) |
| Lỡ xóa nhầm bảng, muốn lấy lại dữ liệu | [Sao lưu và khôi phục](/co-so-du-lieu/sao-luu) |
| `sorry, too many clients already` | [Connection pool và giám sát](/co-so-du-lieu/ket-noi-va-giam-sat) |
| `permission denied for table` | [Phân quyền và bảo mật](/co-so-du-lieu/phan-quyen-va-bao-mat) |
| Nhập dấu nháy vào ô tìm kiếm thì lộ cả bảng | [Phân quyền và bảo mật](/co-so-du-lieu/phan-quyen-va-bao-mat) |
| Vừa sửa xong, tải lại trang vẫn thấy dữ liệu cũ | [Replication](/co-so-du-lieu/replication) |
| Xóa dữ liệu cũ bằng `DELETE` quá lâu | [Partition](/co-so-du-lieu/partition) |
| Không biết NoSQL khác database quan hệ ở đâu | [NoSQL là gì](/co-so-du-lieu/nosql-la-gi) |
| Dữ liệu tạm trong Redis không tự mất, bộ nhớ đầy dần | [Redis](/co-so-du-lieu/redis) |
| Với MongoDB, không biết nên nhúng hay chỉ lưu mã | [MongoDB](/co-so-du-lieu/mongodb) |
| Cassandra báo lỗi đòi dùng `ALLOW FILTERING` | [Cassandra](/co-so-du-lieu/cassandra) |
| Tìm bạn của bạn nhiều bước, câu SQL quá dài | [Neo4j](/co-so-du-lieu/neo4j) |
| Dữ liệu quá lớn, một máy không chứa nổi | [Sharding và CAP](/co-so-du-lieu/sharding-va-cap) |
| Chạy báo cáo thì trang bán hàng chậm theo | [OLTP và OLAP](/co-so-du-lieu/oltp-va-olap) |
| Không biết có nên thêm Redis hay MongoDB | [Chọn database nào](/co-so-du-lieu/chon-database) |

## 2. Khi truy vấn ra kết quả sai

Truy vấn sai thường không báo lỗi, chỉ ra con số không đúng. Tìm theo thứ tự này:

1. **Thu nhỏ lại.** Lọc còn một đơn hoặc một khách mà bạn tính tay được, rồi so.
2. **Bỏ `GROUP BY` và các hàm tổng hợp.** Nhìn các dòng thô trước khi gom. Thấy dòng lặp thì lỗi ở phần nối bảng.
3. **Thêm từng `JOIN` một, đếm lại số dòng.** Số dòng tăng hoặc giảm bất ngờ ở đâu thì lỗi ở đó.
4. **Tìm NULL** trong những cột dùng ở `WHERE`, `ON` và `NOT IN`.
5. **Tách thành [CTE](/co-so-du-lieu/cte)**, rồi `SELECT *` từng bước.

## 3. Trước khi sửa dữ liệu thật

- [ ] Có bản sao lưu gần đây, và đã từng thử khôi phục.
- [ ] Đã chạy `SELECT` với đúng điều kiện đó, và số dòng khớp với dự đoán.
- [ ] Đã gõ `BEGIN`, sẵn sàng `ROLLBACK`.
- [ ] Biết chắc mình đang ở database nào. Trong `psql`, gõ `\conninfo` để xem.
