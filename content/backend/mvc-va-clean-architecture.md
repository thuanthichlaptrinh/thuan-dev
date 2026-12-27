---
title: "MVC và Clean Architecture"
seoTitle: "MVC và Clean Architecture là gì? Khác nhau ở đâu, khi nào cần"
description: "MVC chia code thành ba phần, Clean Architecture thêm một quy tắc để phần nghiệp vụ không dính vào framework và database."
hint: "chia code, và giữ phần quan trọng đứng riêng"
group: "application"
order: 61
stage: 5
---

## Khái niệm

**MVC** là cách chia code thành ba phần: Model giữ dữ liệu và quy tắc, View trình bày kết quả, Controller nhận yêu cầu và điều phối hai phần kia.

**Clean Architecture** là cách tổ chức code sao cho phần quy tắc nghiệp vụ không phụ thuộc vào công cụ như framework web hay database. **Quy tắc nghiệp vụ** là những điều đúng với công việc ngoài đời, ví dụ "mỗi người mượn tối đa 5 quyển sách".

Cả hai có chung mục đích: sửa một phần mà không làm hỏng phần khác. MVC trả lời câu hỏi "chia thành những phần nào". Clean Architecture trả lời câu hỏi "phần nào được phụ thuộc vào phần nào".

## Ba phần của MVC

Lấy phần mềm của một thư viện cho mượn sách:

| Phần | Làm gì | Trong thư viện |
|---|---|---|
| **Controller** | Nhận yêu cầu, gọi phần xử lý, chọn câu trả lời | Nhận "cho An mượn quyển này" |
| **Model** | Dữ liệu và các quy tắc đi kèm | Phiếu mượn, tối đa 5 quyển |
| **View** | Trình bày kết quả | Thông tin phiếu mượn trả về |

```flow
web: Trình duyệt (client) @ 0,0.5
c*: Controller (service) @ 1,0.5 | nhận và trả lời
m: Model (service) @ 2,0 | dữ liệu, quy tắc
v: View (service) @ 2,1 | trình bày
web -> c: mượn sách
c -> m: xử lý
c -> v: trình bày
caption: Controller đứng giữa. Nó điều phối, không tự làm hết mọi việc.
```

**View trong backend trả JSON.** JSON là một kiểu văn bản để các chương trình trao đổi dữ liệu. Khi máy chủ trả về cả trang web, View là trang HTML. Khi chỉ trả JSON, View là phần chọn trường nào được gửi ra. Bỏ qua nó thì dễ gửi cả những cột nội bộ, như mật khẩu đã băm.

## Giới hạn của MVC

MVC không nói rõ một việc nhiều bước thì đặt ở đâu. Ví dụ: kiểm tra số sách đang mượn, ghi phiếu, rồi gửi email nhắc hạn trả.

- **Đặt vào Controller** thì nó dài dần, và nơi khác muốn dùng lại phải chép.
- **Đặt vào Model** thì một chỗ vừa biết cột trong bảng, vừa giữ quy tắc, vừa gửi email.

Cách giải quyết phổ biến là tách thêm hai phần: **service** giữ quy tắc và các bước, **repository** đọc và ghi database. Cách chia thành ba lớp này có trong bài [Tổ chức code](/backend/to-chuc-code).

## Các vòng của Clean Architecture

Clean Architecture xếp code thành các vòng tròn lồng nhau. Càng vào trong càng ít thay đổi:

| Vòng | Chứa gì | Trong thư viện |
|---|---|---|
| Trong cùng | Quy tắc nghiệp vụ | Tối đa 5 quyển |
| Thứ hai | Các bước của một việc, gọi là **use case** | Mượn sách: kiểm tra, ghi phiếu, gửi email |
| Thứ ba | Phần chuyển đổi giữa trong và ngoài | Controller, repository |
| Ngoài cùng | Công cụ | Framework web, PostgreSQL |

## Quy tắc phụ thuộc

Quy tắc duy nhất bắt buộc: **vòng ngoài biết vòng trong, vòng trong không biết vòng ngoài.** "Biết" nghĩa là trong code có nhắc tới tên của phần kia.

```flow
h: Controller (service) @ 0,0
r: Repository (service) @ 0,1
u: Use case (service) @ 1,0.5 | các bước
e*: Quy tắc (service) @ 2,0.5 | tối đa 5 quyển
h -> u: biết tới
r -> u: biết tới
u -> e: biết tới
caption: Mọi mũi tên đều chỉ về phía quy tắc, không mũi tên nào đi ra.
```

Use case cần ghi dữ liệu nhưng không được nhắc tới database. Vì vậy nó chỉ khai báo việc mình cần: "ai đó lưu được phiếu mượn". Lời khai báo đó gọi là **interface**. Repository ở vòng ngoài làm đúng theo interface.

Hai kết quả có được:

- Đổi database thì viết một repository khác, quy tắc giữ nguyên.
- Khi test, đưa vào một bản giả lưu trong bộ nhớ, không cần database.

## So với ba lớp

| | Ba lớp | Clean Architecture |
|---|---|---|
| Chia theo việc | Có | Có |
| Service gọi thẳng code database | Thường có | Không, chỉ qua interface |
| Dữ liệu trong code | Thường trùng với bảng | Tách khỏi bảng |
| Số file | Ít | Nhiều hơn |

Ba lớp mà service chỉ dùng interface do chính nó đặt ra thì đã rất gần Clean Architecture.

## Ví dụ

Thư viện cho mượn sách qua trang web. Sau đó có thêm máy mượn tự động ở sảnh, và một chương trình nhập phiếu cũ từ file. Rồi thư viện đổi giới hạn từ 5 lên 7 quyển.

| Cách tổ chức | Phải sửa gì |
|---|---|
| Quy tắc nằm trong Controller | Ba nơi, vì mỗi cách mượn đã chép một bản. Quên một nơi là sai |
| Ba lớp | Một chỗ trong service |
| Clean Architecture | Một chỗ ở vòng trong cùng |

Với thay đổi này, ba lớp đã đủ tốt. Clean Architecture chỉ hơn khi thứ thay đổi là công cụ, ví dụ chuyển phiếu mượn sang một database khác.

## Khi nào dùng

- **MVC:** hầu hết ứng dụng web. Nhiều framework đã chia sẵn như vậy.
- **Ba lớp:** khi có quy tắc nghiệp vụ, hoặc một việc được gọi từ nhiều nơi.
- **Clean Architecture:** khi quy tắc nhiều, hay đổi, và hệ thống phải sống nhiều năm.

API chỉ đọc bảng rồi trả ra thì chưa cần Clean Architecture. Dự án mới chưa rõ quy tắc cũng vậy, vì chia sớm dễ chia sai.

## Khi đã quen

**Đánh đổi của Clean Architecture:**

| Được | Mất |
|---|---|
| Quy tắc ở một chỗ, test nhanh | Nhiều file, người mới khó lần theo |
| Đổi công cụ ít ảnh hưởng quy tắc | Dữ liệu phải đổi dạng nhiều lần khi đi qua các vòng |

Ví dụ, thêm ô "ghi chú" vào phiếu mượn thì phải sửa dữ liệu nhận vào, phiếu mượn, repository và dữ liệu trả ra.

**Cây thư mục mẫu.** Chia theo tính năng trước, rồi mới chia vòng:

```text
loans/
  domain/        phiếu mượn, quy tắc 5 quyển
  application/   use case mượn sách, interface lưu phiếu
  adapters/
    http/        controller, dữ liệu nhận và trả
    postgres/    repository
main             nơi duy nhất nối các phần lại
```

**Hexagonal** (còn gọi là Ports and Adapters) là cùng ý tưởng với tên khác. "Port" là interface, "adapter" là phần làm theo nó.

**Chuyển dần từ code cũ:**

1. Chọn một việc nhiều quy tắc nhất, để yên phần còn lại.
2. Gom quy tắc của nó về một chỗ và viết test.
3. Đặt interface cạnh use case, cho repository làm theo.

Nguyên tắc phía sau có ở [SOLID](/design-pattern/nen-tang#5-solid). Chia hệ thống thành nhiều chương trình riêng là chuyện khác, xem [Microservices](/system-design/microservices).

## Tự kiểm tra

<details>
<summary>1. Backend chỉ trả JSON thì có còn View không?</summary>

Còn. View là phần chọn trường nào được gửi ra và tên của chúng.
</details>

<details>
<summary>2. File chứa quy tắc "tối đa 5 quyển" có nhắc tới tên framework web. Sai ở đâu?</summary>

Vòng trong đang biết vòng ngoài. Đổi framework thì phải sửa cả file quy tắc, và test quy tắc cũng phải có framework đi kèm.
</details>

<details>
<summary>3. Trang liệt kê sách chỉ đọc bảng rồi trả ra. Có nên dựng đủ bốn vòng không?</summary>

Không. Ở đó không có quy tắc nào để bảo vệ, các vòng chỉ chuyển tiếp dữ liệu cho nhau.
</details>
