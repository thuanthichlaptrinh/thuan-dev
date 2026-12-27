---
title: "Lập trình cần biết gì"
seoTitle: "Học lập trình gì trước khi học backend? Biến, hàm, collection, OOP"
description: "Các khái niệm lập trình cần nắm trước khi làm backend: biến, kiểu dữ liệu, hàm, collection, OOP, interface và exception."
hint: "biến, hàm, collection, OOP"
group: "foundation"
order: 3
stage: 0
---

Bài này giải thích khái niệm, không dạy cú pháp. Cú pháp thì học bằng [tài liệu của ngôn ngữ bạn chọn](/backend/lo-trinh#học-thêm-ở-đâu).

## Ngôn ngữ lập trình

**Ngôn ngữ lập trình** là cách để con người viết ra các bước cho máy tính làm theo. Java, C#, PHP, JavaScript và Python đều dùng tốt cho backend.

Các khái niệm dưới đây có ở cả năm ngôn ngữ đó. Hãy chọn **một** và học cho chắc.

## Các khái niệm cơ bản

| Khái niệm | Là gì |
|---|---|
| **Biến** | Tên đặt cho một giá trị, để dùng lại về sau |
| **Kiểu dữ liệu** | Loại của giá trị: số, chữ, đúng hoặc sai |
| **Điều kiện** | Chọn làm việc này hay việc kia, tùy đúng hay sai |
| **Vòng lặp** | Làm lại một việc nhiều lần |
| **Hàm** | Một nhóm các bước được đặt tên, nhận đầu vào và trả kết quả |

## Collection

**Collection** là kiểu dữ liệu chứa nhiều giá trị. Ba loại hay dùng:

| Loại | Đặc điểm | Dùng khi |
|---|---|---|
| **List** | Có thứ tự, cho phép trùng | Danh sách bài viết |
| **Set** | Không cho phép trùng | Các nhãn của một bài viết |
| **Map** | Từng cặp khóa và giá trị, tìm nhanh theo khóa | Từ mã người dùng tìm ra người dùng |

Tên gọi khác nhau chút ít tùy ngôn ngữ. Ví dụ, Map trong Python gọi là *dict*, còn PHP dùng *array* cho cả ba việc.

## OOP

**OOP**, lập trình hướng đối tượng, là cách viết chương trình bằng các **đối tượng**. Mỗi đối tượng gom dữ liệu và những việc nó làm được vào một chỗ.

- **Class** là bản thiết kế.
- **Đối tượng** (object) là thứ được tạo ra từ bản thiết kế đó.
- **Thuộc tính** là dữ liệu của đối tượng. **Phương thức** là việc đối tượng làm được.

Ví dụ class *Xe*: thuộc tính là màu và tốc độ, phương thức là chạy và dừng. Chiếc xe đỏ và chiếc xe xanh là hai đối tượng.

Bốn tính chất của OOP:

| Tính chất | Tiếng Anh | Nghĩa là |
|---|---|---|
| **Đóng gói** | Encapsulation | Giấu dữ liệu bên trong, bên ngoài chỉ dùng qua phương thức |
| **Kế thừa** | Inheritance | Class con dùng lại những gì class cha đã có |
| **Đa hình** | Polymorphism | Cùng một lời gọi, mỗi loại đối tượng làm theo cách riêng |
| **Trừu tượng** | Abstraction | Chỉ cho thấy làm được gì, giấu cách làm |

## Interface

**Interface** là danh sách phương thức mà một class cam kết sẽ có, chưa nói cách làm.

Ví dụ interface *Thanh toán* có hai việc: thu tiền và hoàn tiền. Class *Thẻ ngân hàng* và class *Ví điện tử* đều làm hai việc đó, mỗi class một cách. Phần code còn lại chỉ cần biết *Thanh toán*, không cần biết đang dùng loại nào.

## Exception

**Exception** là cách ngôn ngữ báo rằng có lỗi xảy ra khi chương trình đang chạy, như mất mạng hoặc không tìm thấy file. Bắt được exception thì chương trình xử lý tiếp được, thay vì dừng đột ngột.

## Thứ tự học

1. Biến, kiểu dữ liệu, điều kiện, vòng lặp, hàm.
2. List, Set, Map.
3. Class, đối tượng và bốn tính chất của OOP.
4. Interface và exception.

Sau mỗi bước, tự viết một chương trình nhỏ. Ví dụ: máy tính đơn giản, danh sách việc cần làm, quản lý sách.

**Đủ để đi tiếp khi:** bạn tự viết được chương trình thêm, xem, sửa, xóa một danh sách mà không chép từ đâu.

Bài tiếp theo: [Database là gì](/backend/database-la-gi). Muốn hiểu kỹ hơn về OOP, đọc [Nền tảng](/design-pattern/nen-tang).

## Tự kiểm tra

<details>
<summary>1. Class và đối tượng khác nhau thế nào?</summary>

Class là bản thiết kế, đối tượng được tạo ra từ bản thiết kế đó. Một class tạo được nhiều đối tượng.
</details>

<details>
<summary>2. Cần một nhóm giá trị không trùng nhau thì dùng List, Set hay Map?</summary>

Set.
</details>

<details>
<summary>3. Interface có nói cách làm không?</summary>

Không. Nó chỉ nói phải làm được những việc gì. Cách làm do từng class quyết định.
</details>
