---
title: "Microservices"
seoTitle: "Microservices là gì? Khi nào nên tách khỏi monolith"
description: "Chia ứng dụng thành nhiều dịch vụ nhỏ chạy và phát hành độc lập. Lợi ích là có thật, và cái giá cũng vậy."
hint: "chia nhỏ khi có lý do"
group: "reliability"
order: 23
stage: 3
---

## Vấn đề

Hệ thống đặt vé bắt đầu là một ứng dụng duy nhất, gọi là **monolith**. Ba năm sau, năm nhóm cùng sửa một chỗ code. Nhóm thanh toán sửa một dòng cũng phải chờ kiểm thử lại toàn bộ và chờ lịch phát hành chung. Trang xem sự kiện cần 20 máy lúc mở bán, nên phần quản trị vốn hầu như không ai dùng cũng phải chạy theo trên 20 máy đó.

Vấn đề ở đây chủ yếu là **con người và nhịp phát hành**, không phải tốc độ. Nhầm hai thứ này là lý do nhiều dự án tách dịch vụ rồi khổ hơn.

## Ý tưởng

Tách ứng dụng thành các dịch vụ theo mảng nghiệp vụ. Mỗi dịch vụ do một nhóm chịu trách nhiệm, có database riêng, và phát hành mà không cần hỏi nhóm khác.

```flow
client: Trình duyệt (client) @ 0,1
gw: API gateway (balancer) @ 1,1
event: Sự kiện (service) @ 2,0
book*: Đặt vé (service) @ 2,1
pay: Thanh toán (service) @ 2,2
edb: DB sự kiện (database) @ 3,0
bdb: DB đặt vé (database) @ 3,1
pdb: DB thanh toán (database) @ 3,2
client -> gw
gw -> event
gw -> book
gw -> pay
event -> edb
book -> bdb
pay -> pdb
caption: Mỗi dịch vụ giữ dữ liệu của mình. Dịch vụ khác muốn dùng thì phải gọi API hoặc nghe sự kiện, không đọc thẳng database.
```

Điểm mấu chốt là database riêng. Hai dịch vụ chung một bảng thì đổi một cột vẫn phải phối hợp phát hành cùng lúc. Lúc đó bạn có đủ cái khó của hệ phân tán mà không có sự độc lập.

Bấm qua từng bước để xem mỗi lần tách đổi được gì và phải trả giá gì:

```simulation
microservices
```

## Cái giá phải trả

Một lời gọi hàm trong cùng chương trình gần như tức thì và không bao giờ mất. Đổi nó thành lời gọi qua mạng là chuyện khác:

- **Chậm hơn**, và có thể hết giờ, lỗi, hoặc đã xong mà bạn không biết. Mọi lời gọi giờ cần [timeout](/system-design/timeout-va-circuit-breaker) và [idempotency](/system-design/idempotency-va-retry).
- **Mất transaction chung.** Đặt vé và trừ tiền ở hai database phải dùng [saga](/system-design/outbox-va-saga).
- **Mất `JOIN`.** Danh sách đơn kèm tên sự kiện phải gọi hai dịch vụ rồi ghép, hoặc chép sẵn tên sự kiện sang.
- **Khó tìm lỗi.** Một cú bấm đi qua năm dịch vụ, cần tracing mới lần ra chậm ở đâu.
- **Vận hành nhân lên:** mỗi dịch vụ có quy trình phát hành, cảnh báo, bản vá bảo mật riêng.

Độ sẵn sàng cũng giảm. Nếu một request phải đi qua năm dịch vụ nối tiếp, mỗi dịch vụ sẵn sàng 99,9% và hỏng độc lập, thì cả chuỗi chỉ còn 0,999⁵, khoảng 99,5%. Trong một tháng 30 ngày, thời gian hỏng cho phép tăng từ 43 phút lên khoảng 3,6 giờ.

## Bước trung gian: modular monolith

Phần lớn lợi ích về tổ chức code có thể lấy được mà chưa cần mạng ở giữa. **Modular monolith** vẫn là một ứng dụng, một lần phát hành, nhưng bên trong chia thành các module có ranh giới rõ:

- Module khác chỉ gọi qua interface công khai, không đụng vào class bên trong.
- Mỗi module có nhóm bảng riêng, module khác không truy vấn thẳng.
- Có công cụ kiểm tra để ranh giới không bị phá dần.

| | Monolith không ranh giới | Modular monolith | Microservices |
|---|---|---|---|
| Phát hành | Chung | Chung | Riêng từng dịch vụ |
| Gọi nhau | Gọi hàm tùy ý | Gọi hàm qua interface | Qua mạng |
| Transaction | Một database | Một database | Không có chung |
| Đổi ranh giới | Dễ, nhưng rối | Dễ | Khó, vì dữ liệu đã tách |
| Số thứ phải vận hành | Ít | Ít | Nhiều |

Dòng "Đổi ranh giới" là lý do nên bắt đầu từ đây. Lúc mới làm, bạn chưa biết ranh giới đúng nằm ở đâu. Vẽ sai trong một ứng dụng thì sửa trong vài ngày, vẽ sai giữa các dịch vụ thì phải chuyển cả dữ liệu.

## Tách ở đâu

Tách theo **nghiệp vụ**, không tách theo tầng kỹ thuật. "Dịch vụ đặt vé" thay đổi khi luật đặt vé thay đổi. "Dịch vụ truy cập database" thì thay đổi mỗi khi bất kỳ ai làm bất kỳ việc gì.

Dấu hiệu ranh giới đang sai:

- Hai dịch vụ hầu như luôn phải phát hành cùng nhau.
- Một thao tác đơn giản phải gọi qua lại nhiều lần giữa hai bên.
- Phải dùng saga cho việc mà trước đây một transaction là xong.

## Tách dần

Đừng viết lại tất cả. Chọn một phần có lý do rõ nhất và ít ràng buộc nhất, rồi chuyển từng bước:

```flow
client: Trình duyệt (client) @ 0,0.5
gw*: API gateway (balancer) @ 1,0.5 | chia theo đường dẫn
notify: Thông báo (service) @ 2,0 | dịch vụ mới
mono: Monolith (service) @ 2,1 | phần còn lại
client -> gw
gw -> notify: đã tách
gw -> mono: chưa tách
caption: Người dùng không thấy khác biệt. Tách hỏng thì chuyển đường dẫn về lại monolith.
```

Cách này thường gọi là **strangler fig**: phần mới lớn dần quanh phần cũ tới khi phần cũ không còn gì. Với hệ thống đặt vé, phần gửi thông báo hợp để tách đầu tiên, vì nó chạy sau, không cần chung transaction, và hỏng cũng không chặn việc bán vé.

## Đánh đổi

| Được | Mất |
|---|---|
| Mỗi nhóm phát hành theo nhịp của mình | Lỗi mạng, dữ liệu không khớp tức thời |
| Mở rộng riêng phần cần nhiều máy | Nhiều thứ phải vận hành và theo dõi |
| Một dịch vụ hỏng không nhất thiết kéo sập tất cả | Phải chủ động thiết kế cho việc đó, nếu không còn dễ sập hơn |
| Mỗi dịch vụ chọn công nghệ phù hợp | Khó chia sẻ người và kinh nghiệm giữa các nhóm |

## Khi nào dùng

- Nhiều nhóm đang chờ nhau để phát hành, và ranh giới nghiệp vụ đã rõ.
- Một phần có nhu cầu tài nguyên khác hẳn, ví dụ xử lý ảnh cần nhiều CPU.
- Một phần cần tách riêng vì bảo mật hoặc quy định, ví dụ xử lý thẻ thanh toán.

## Khi nào chưa cần

- Một nhóm nhỏ. Một nhóm có mười dịch vụ thì mỗi người phải nuôi hơn một dịch vụ.
- Ứng dụng chậm. Hãy [đo](/system-design/do-luong), thêm index, thêm cache trước. Tách ra thường làm chậm thêm.
- Chưa có phát hành tự động, log tập trung và cảnh báo. Thiếu những thứ này, mỗi dịch vụ mới là một nơi hỏng mà không ai biết.
- Code đang rối. Tách một khối rối ra thì được nhiều khối rối nối với nhau qua mạng.

Chạy nhiều bản của cùng một monolith sau [load balancer](/system-design/load-balancer) đã đáp ứng được rất nhiều người dùng. Cần thêm máy không phải là lý do để tách.

## Trong thực tế

- **Shopify** công khai việc họ chọn hướng modular monolith cho ứng dụng chính, thay vì tách hết thành dịch vụ nhỏ.
- **Amazon** thường được nhắc tới với quy tắc nhóm nhỏ tự chịu trách nhiệm trọn vẹn dịch vụ của mình. Lợi ích chính ở đó là về tổ chức.
- **Kubernetes, service mesh, API gateway** ra đời phần lớn để giải quyết những khó khăn do có nhiều dịch vụ. Chưa có nhiều dịch vụ thì thường chưa cần chúng.

## Tự kiểm tra

<details>
<summary>1. Vì sao hai dịch vụ dùng chung database là dấu hiệu xấu?</summary>

Chúng bị buộc vào cùng một cấu trúc bảng. Một bên đổi cột thì bên kia hỏng, nên vẫn phải phối hợp phát hành như monolith, mà lại thêm lỗi mạng.
</details>

<details>
<summary>2. Trang xem sự kiện cần 20 máy, phần quản trị chỉ cần 1. Có bắt buộc phải tách không?</summary>

Không. Có thể chạy cùng một ứng dụng nhưng chia thành hai nhóm máy, load balancer đưa đường dẫn quản trị vào nhóm nhỏ. Phần code thừa trên 20 máy thường tốn không đáng kể.
</details>

<details>
<summary>3. Một request đi qua ba dịch vụ nối tiếp, mỗi dịch vụ sẵn sàng 99,9%. Cả chuỗi sẵn sàng bao nhiêu?</summary>

0,999 × 0,999 × 0,999, khoảng 99,7%, nếu chúng hỏng độc lập với nhau. Muốn tốt hơn thì phải bớt phụ thuộc: chuyển sang gửi sự kiện, hoặc có cách trả lời khi một dịch vụ hỏng.
</details>
