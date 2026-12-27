---
title: "Test với database thật"
seoTitle: "Integration test với database thật: Testcontainers và test tranh chấp"
description: "Vì sao mock và database giả lập bỏ sót lỗi, cách test trên đúng loại database sẽ chạy thật, và cách test 100 người cùng giành một ghế."
hint: "test truy vấn, ràng buộc và tranh chấp"
group: "application"
order: 35
stage: 2
---

## Khái niệm

**Test** là đoạn code kiểm tra code khác có chạy đúng không. Chạy lại được bất cứ lúc nào, nên sau mỗi lần sửa bạn biết ngay có làm hỏng gì.

| Loại | Kiểm tra gì | Tốc độ |
|---|---|---|
| **Unit test** | Một hàm hoặc một class, tách riêng | Rất nhanh |
| **Integration test** | Nhiều phần chạy cùng nhau, như code và database | Chậm hơn |
| **End-to-end test** | Cả ứng dụng, giống người dùng thật | Chậm nhất |

**Mock** là đồ giả thay cho một phần thật, để test chạy nhanh và không phụ thuộc bên ngoài.

Bài này nói về integration test: chạy test với đúng loại database mà ứng dụng dùng.

## Vấn đề thực tế

Luật "mỗi ghế chỉ nằm trong một đơn chưa hủy" được giữ bằng một index của PostgreSQL:

```sql
CREATE UNIQUE INDEX uq_booking_items_active_seat
    ON booking_items (seat_id) WHERE cancelled_at IS NULL;
```

Bạn test bằng một repository giả. Test xanh, nhưng nó chỉ xác nhận rằng code gọi đúng hàm bạn vừa bảo nó gọi. Index viết sai vẫn xanh.

Nhiều dự án dùng một database nhẹ hơn để test. Khi đó khác biệt lại lộ ra ở chỗ quan trọng: H2, hay dùng với Java, không hiểu phần `WHERE` của index trên, còn SQLite không có `SELECT ... FOR UPDATE`.

## Cách giải quyết

Dùng **đúng loại và đúng phiên bản database sẽ chạy thật**. Cách phổ biến là bật nó trong một container khi test bắt đầu và xóa khi xong. **Testcontainers** làm việc này, có bản cho Java, Node.js, Python, PHP và nhiều ngôn ngữ khác.

```sequence
test: Test
pg: PostgreSQL
app: Ứng dụng
test -> pg: bật container
app -> pg: chạy migration
test -> app: đặt ghế A10
app -> pg: UPDATE, INSERT
app --> test: kết quả
test -> pg: xóa container
caption: Test đi qua đúng migration, đúng ràng buộc và đúng database như bản thật.
```

Nhờ vậy, mỗi lần chạy test cũng là một lần chạy thử toàn bộ [migration](/backend/migration).

## Test gì ở đâu

| Loại | Kiểm tra | Tốc độ | Số lượng |
|---|---|---|---|
| Unit test | Quy tắc: tối đa 4 ghế, tính tổng tiền | Mili giây | Nhiều |
| Test với database | Truy vấn, ràng buộc, transaction, tranh chấp | Chậm hơn, và mất vài giây để bật | Vừa |
| Test qua HTTP | Đường dẫn, mã lỗi, phân quyền | Tương tự | Ít, cho luồng chính |

Tách phần nghiệp vụ như ở bài [Tổ chức code](/backend/to-chuc-code) thì phần lớn test nằm ở dòng đầu.

## Dữ liệu của mỗi test

Test không được phụ thuộc vào test chạy trước nó. Có hai cách dọn:

| Cách | Hợp với |
|---|---|
| Chạy test trong một transaction rồi hủy | Test một luồng, chỉ kiểm tra truy vấn |
| `TRUNCATE` các bảng trước mỗi test | Test nhiều luồng, hoặc gọi qua HTTP |

Dọn **trước** mỗi test tốt hơn dọn sau. Test hỏng thì dữ liệu vẫn còn để bạn xem.

Mỗi test tự tạo đúng dữ liệu nó cần. Một bộ dữ liệu chung khổng lồ thì sửa một dòng là hỏng chục test không liên quan.

## Test 100 người giành một ghế

Đây là test đáng viết nhất của hệ thống đặt vé. Nếu bạn chưa học về khóa và connection pool, đọc lướt phần này rồi quay lại sau khi xem [Transaction và lock](/system-design/transaction-va-lock) và [Concurrency và I/O](/system-design/concurrency-va-io).

Các bước:

1. Tạo một ghế trống, commit.
2. Chuẩn bị 100 lời gọi đặt ghế đó. Mỗi lời gọi một transaction riêng, lấy kết nối từ connection pool như khi chạy thật.
3. Cho tất cả **xuất phát cùng lúc**. Nếu không, chúng chạy gần như lần lượt và code sai vẫn qua được.
4. Kiểm tra đúng 1 thành công **và** đúng 99 bị từ chối vì ghế đã bán. Chỉ đếm số thành công thì 99 cái còn lại có thể hỏng vì lý do khác mà bạn không biết.

Trong một lần thử với code đọc trạng thái trước rồi mới ghi, không khóa và không có index duy nhất, **10 người cùng mua được một ghế**. Con số 10 đến từ connection pool: có 10 kết nối nên 10 transaction đầu tiên cùng đọc thấy ghế còn trống.

**Bẫy hay gặp:** tạo ghế bên trong một transaction chưa commit của test. 100 lời gọi kia dùng kết nối khác nên không thấy ghế nào, và tất cả cùng thất bại.

## Giữ cho test nhanh

- Bật container **một lần** cho cả bộ test, chỉ dọn dữ liệu giữa các test.
- Đừng dùng database cho thứ không cần database.
- Chạy cùng bộ test đó trên CI ở mỗi lần push. Test chỉ chạy trên máy một người thì sớm muộn cũng bị quên.

## Đánh đổi

| Được | Mất |
|---|---|
| Lỗi SQL, ràng buộc, khóa lộ ra ngay | Cần Docker trên máy và trên CI |
| Kiểm tra luôn migration | Chậm hơn unit test nhiều lần |
| Không ai phải cài database để chạy test | Lần đầu phải tải image |

## Khi nào chưa cần

- Quy tắc không chạm database. Unit test nhanh và rõ hơn.
- Dịch vụ của bên thứ ba như cổng thanh toán. Dùng một máy chủ HTTP giả trả về đúng những gì tài liệu của họ mô tả, kể cả lỗi và chậm.

## Tự kiểm tra

<details>
<summary>1. Khi nào repository giả vẫn hữu ích?</summary>

Khi thứ đang kiểm tra là quy tắc ở service, không phải truy vấn. Ví dụ: đặt 5 ghế thì bị từ chối trước khi chạm tới dữ liệu. Còn câu SQL thì phải chạy trên database thật mới biết đúng sai.
</details>

<details>
<summary>2. Test tranh chấp chạy xanh một lần. Đã chắc là code đúng chưa?</summary>

Chưa. Hãy cố ý viết bản sai và xem test có đỏ không. Test chưa từng đỏ thì chưa biết nó có bắt được lỗi hay không. Chốt chặn chắc chắn nhất vẫn là ràng buộc trong database.
</details>

<details>
<summary>3. Chạy riêng từng test thì xanh, chạy cả bộ thì đỏ. Nghĩ tới điều gì đầu tiên?</summary>

Dữ liệu sót lại từ test trước, hoặc hai test chạy song song cùng dùng một bảng. Kiểm tra bước dọn dữ liệu trước.
</details>
