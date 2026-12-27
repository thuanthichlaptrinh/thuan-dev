---
title: "SLO và giám sát"
seoTitle: "SLI, SLO, error budget là gì? Log, metric và trace"
description: "Biết hệ thống có đang phục vụ người dùng đủ tốt không, bằng con số đo được, và chỉ gọi người dậy khi thật sự cần."
hint: "đo điều người dùng thấy"
group: "reliability"
order: 24
stage: 3
---

## Vấn đề

2 giờ sáng, điện thoại reo: CPU một máy lên 90%. Bạn dậy kiểm tra, trang vẫn chạy bình thường. Tuần sau, khách phàn nàn trên mạng là không thanh toán được suốt 40 phút, còn mọi biểu đồ đều xanh.

Cả hai lần đều đo sai thứ. CPU cao chưa chắc có ai bị ảnh hưởng, còn thứ người dùng quan tâm thì không ai đo.

## Ý tưởng

Bắt đầu từ người dùng: họ cần gì, đo điều đó bằng con số nào, và mức nào là đủ tốt.

| Khái niệm | Nghĩa | Ví dụ |
|---|---|---|
| SLI | Con số đo chất lượng phục vụ | Tỉ lệ request đặt vé không bị lỗi máy chủ |
| SLO | Mục tiêu cho con số đó | 99,9% trong 30 ngày |
| SLA | Cam kết với khách hàng, vi phạm thì đền | 99,5%, hoàn 10% phí nếu thấp hơn |

SLO nên chặt hơn SLA, để bạn biết mình có vấn đề trước khi phải đền.

Cùng một hệ thống, bấm qua từng bước để xem đo khác đi thì ai được gọi dậy và khi nào:

```simulation
slo-va-giam-sat
```

## Chọn SLI

SLI dễ dùng nhất có dạng tỉ lệ: **số lần tốt chia cho tổng số lần**.

- **Tính sẵn sàng:** request đặt vé không trả về 5xx, chia cho tổng request đặt vé.
- **Tốc độ:** request đặt vé trả lời trong 500 ms, chia cho tổng.

Trả về 409 "ghế đã bán" là phục vụ đúng, không tính là lỗi. Nhưng đừng loại hết 4xx rồi quên: nếu bản phát hành mới khiến mọi người đều nhận 400, SLI vẫn xanh trong khi không ai mua được vé. Vì vậy nên theo dõi thêm một con số nghiệp vụ, như số đơn thành công mỗi phút.

Đo càng gần người dùng càng tốt. Đo ở load balancer thấy được cả lúc ứng dụng chết. Đo bên trong ứng dụng thì khi nó chết cũng chẳng còn ai báo.

## Error budget

SLO 99,9% có nghĩa là bạn **được phép** hỏng 0,1%. Phần đó gọi là **error budget**. Trong 30 ngày có 43.200 phút:

| SLO | Được phép hỏng trong 30 ngày |
|---|---|
| 99% | 432 phút, khoảng 7,2 giờ |
| 99,9% | 43,2 phút |
| 99,95% | 21,6 phút |
| 99,99% | 4,3 phút |

Tính theo request cũng vậy: 2 triệu request mỗi tháng với SLO 99,9% thì được phép lỗi 2.000 request.

Ngân sách này giúp chấm dứt một cuộc cãi nhau quen thuộc. Còn nhiều ngân sách thì cứ phát hành nhanh. Sắp hết thì dừng tính năng mới, dành thời gian sửa cho ổn định. Quyết định dựa trên con số đã thống nhất từ trước.

Mỗi số 9 thêm vào đắt hơn hẳn số trước. Với 99,99%, bạn có 4,3 phút mỗi tháng, ít hơn thời gian một người thức dậy và mở máy. Muốn đạt được thì việc khắc phục phải tự động. Hãy hỏi người dùng có nhận ra khác biệt không trước khi đặt mục tiêu đó.

## Ba loại dữ liệu

```flow
app: Ứng dụng (service) @ 0,1
metric*: Metric (database) @ 1,0 | có vấn đề không
trace: Trace (database) @ 1,1 | chậm ở đâu
log: Log (database) @ 1,2 | chuyện gì xảy ra
alert: Cảnh báo (external) @ 2,0 | gọi người trực
app --> metric
app --> trace
app --> log
metric -> alert: vượt ngưỡng
caption: Metric cho biết đang có chuyện, trace chỉ ra chỗ nào, log giải thích vì sao.
```

| | Metric | Log | Trace |
|---|---|---|---|
| Là gì | Con số theo thời gian | Dòng ghi lại một sự việc | Đường đi của một request qua các dịch vụ |
| Trả lời | Tỉ lệ lỗi có tăng không? | Đơn 55 lỗi vì sao? | 800 ms mất ở đoạn nào? |
| Chi phí | Thấp, không tăng theo số request | Tăng theo số request | Thường chỉ giữ lại một phần |

Vài thói quen đáng có:

- **Metric:** đừng gắn nhãn có vô số giá trị như mã người dùng. Mỗi giá trị tạo ra một chuỗi số riêng, hệ thống giám sát sẽ hết bộ nhớ.
- **Log:** ghi có cấu trúc (JSON) kèm mã request, để tìm được mọi dòng của cùng một request. Không ghi mật khẩu, token hay số thẻ.
- **Trace:** truyền mã trace qua mọi lời gọi, kể cả qua [message queue](/system-design/message-queue). Đứt một chỗ là mất phần sau.

Với tốc độ, nhìn p95 và p99, đừng nhìn trung bình. Cũng đừng lấy trung bình p95 của các máy: con số đó không phải p95 của cả hệ thống. Phải gộp dữ liệu gốc rồi mới tính. Xem [Đo lường](/system-design/do-luong).

## Cảnh báo theo triệu chứng

Triệu chứng là thứ người dùng cảm thấy: lỗi, chậm, không mua được. Nguyên nhân là CPU cao, đĩa đầy, một máy chết. Có vô số nguyên nhân, và nhiều cái không gây hại gì. Nên **gọi người theo triệu chứng, dùng nguyên nhân để tra cứu**.

Mỗi cảnh báo gọi người dậy phải qua được ba câu hỏi: người dùng có đang bị ảnh hưởng không, có cần làm ngay không, và người trực có làm được gì không. Trượt một câu thì chuyển thành việc xem vào giờ làm. Ngoại lệ hợp lý là thứ chắc chắn sắp thành sự cố, như đĩa sẽ đầy trong 4 giờ tới.

### Cảnh báo theo tốc độ tiêu ngân sách

Đặt ngưỡng cố định "lỗi trên 0,1%" thì một cú nhấp nháy vài giây cũng gọi người. Tốt hơn là hỏi: với tốc độ này, bao lâu nữa hết ngân sách?

**Burn rate** bằng 1 nghĩa là tiêu vừa hết trong 30 ngày. Với SLO 99,9%, nếu tỉ lệ lỗi trong một giờ qua là 1,44% thì burn rate là 1,44 / 0,1 = 14,4. Giờ đó đã tiêu 14,4 / 720 = 2% ngân sách của cả tháng, và cứ thế thì hết trong khoảng 50 giờ. Đáng gọi người.

Lỗi 0,2% kéo dài nhiều ngày thì burn rate là 2, hết ngân sách sau 15 ngày. Đáng sửa, nhưng để sáng mai.

## Sau sự cố

Viết lại chuyện đã xảy ra: diễn biến theo thời gian, ảnh hưởng tới ai, phát hiện bằng cách nào, và việc cần làm để không lặp lại. Tập trung vào **vì sao hệ thống cho phép lỗi đó xảy ra**, không phải ai gây ra. Tìm người để trách thì lần sau không ai dám kể thật.

## Đánh đổi

| Được | Mất |
|---|---|
| Biết sớm khi người dùng bị ảnh hưởng | Công sức gắn đo đạc và chi phí lưu dữ liệu |
| Ít bị gọi dậy vô ích | Phải thống nhất mục tiêu giữa kỹ thuật và kinh doanh |
| Có căn cứ để chọn giữa tính năng và ổn định | SLO chọn sai thì mọi người tối ưu nhầm thứ |

## Khi nào dùng

- **Metric và cảnh báo cơ bản:** ngay khi có người dùng thật.
- **SLO và error budget:** khi có nhiều nhóm, hoặc thường xuyên tranh cãi giữa làm nhanh và làm chắc.
- **Tracing:** khi một request đi qua từ hai, ba dịch vụ trở lên.

## Khi nào chưa cần

- Sản phẩm chưa ra mắt hoặc rất ít người dùng. Vài chục request mỗi ngày thì một lỗi đã làm tỉ lệ nhảy vọt, con số không nói lên điều gì.
- SLO cho mọi API. Chọn hai, ba luồng quan trọng nhất: xem sự kiện, đặt vé, thanh toán.

## Trong thực tế

- **Prometheus** thu thập metric và **Grafana** vẽ biểu đồ là cặp mã nguồn mở rất phổ biến.
- **OpenTelemetry** là chuẩn chung để ứng dụng phát ra metric, log và trace mà không gắn chặt với một nhà cung cấp.
- Sách **Site Reliability Engineering** của Google, đọc miễn phí trên mạng, là nguồn phổ biến cách làm với SLO và error budget.

## Tự kiểm tra

<details>
<summary>1. SLO 99,9%, tháng này đã hỏng 30 phút. Còn lại bao nhiêu ngân sách?</summary>

43,2 trừ 30 còn 13,2 phút, khoảng 30% ngân sách của 30 ngày. Nên cẩn thận với các lần phát hành rủi ro trong thời gian còn lại.
</details>

<details>
<summary>2. Một trong năm máy chết lúc 3 giờ sáng, load balancer đã tự loại nó, không ai bị lỗi. Có nên gọi người trực không?</summary>

Không. Người dùng không bị ảnh hưởng và bốn máy còn lại đủ sức vào ban đêm. Ghi lại để xử lý buổi sáng, trước giờ cao điểm.
</details>

<details>
<summary>3. Tỉ lệ lỗi là 0,5% với SLO 99,9%. Burn rate là bao nhiêu và bao lâu thì hết ngân sách?</summary>

0,5 / 0,1 = 5. Ngân sách 30 ngày sẽ hết sau 30 / 5 = 6 ngày.
</details>
