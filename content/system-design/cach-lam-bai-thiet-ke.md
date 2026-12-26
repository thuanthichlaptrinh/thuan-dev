---
title: "Cách làm bài thiết kế"
seoTitle: "Cách làm bài phỏng vấn system design trong 45 phút"
description: "Bảy bước đi từ một đề bài mơ hồ tới bản thiết kế có lý do, dùng được cả khi phỏng vấn lẫn khi làm dự án thật."
hint: "bảy bước cho mọi đề"
group: "case"
order: 25
stage: 4
---

## Vấn đề

Đề bài thường chỉ có một câu: "Thiết kế hệ thống đặt vé" hoặc "Thiết kế một cái như Twitter". Phản xạ hay gặp là vẽ ngay: load balancer, Redis, Kafka, vài microservice. Hỏi vì sao cần Kafka thì không trả lời được.

Đề mơ hồ là cố ý. Người ra đề, cũng như khách hàng thật, muốn xem bạn **thu hẹp bài toán** thế nào rồi mới giải. Hai người có thể ra hai bản thiết kế khác hẳn nhau và cả hai đều đúng, vì họ chọn yêu cầu khác nhau.

## Ý tưởng

Đi từ ngoài vào trong: cần làm gì, lớn cỡ nào, rồi mới tới dùng gì. Mỗi thành phần xuất hiện trên sơ đồ phải trả lời được một yêu cầu hoặc một con số đã nói trước đó.

```flow
req*: Yêu cầu (client) @ 0,0 | làm gì, bỏ gì
load: Ước lượng (external) @ 1,0 | lớn cỡ nào
api: API (service) @ 2,0 | ai gọi gì
data: Dữ liệu (database) @ 2,1 | lưu và đọc
draw: Sơ đồ (balancer) @ 1,1 | bản đơn giản
deep: Điểm nghẽn (queue) @ 0,1 | hỏng ở đâu
req -> load
load -> api
api -> data
data -> draw
draw -> deep
deep -> req: đánh đổi
caption: Bước cuối luôn quay về yêu cầu, vì chỉ yêu cầu mới cho biết một đánh đổi có chấp nhận được hay không.
```

## Bảy bước

### 1. Yêu cầu

Chia làm hai loại và viết ra chỗ ai cũng nhìn thấy:

- **Chức năng:** người dùng làm được gì. Chọn 3 đến 4 việc chính, nói rõ những việc bỏ qua.
- **Phi chức năng:** nhanh cỡ nào, được phép hỏng bao lâu, dữ liệu có được phép cũ không.

Câu hỏi đáng giá nhất thường là về dữ liệu sai: "Chuyện gì tuyệt đối không được xảy ra?". Với đặt vé là bán một ghế cho hai người. Với news feed, bài hiện chậm vài giây chẳng sao. Hai câu trả lời đó dẫn tới hai kiểu thiết kế khác nhau.

### 2. Ước lượng tải

Mục đích là biết bài toán thuộc cỡ nào, không phải tính cho chính xác. Vài con số đủ dùng: request mỗi giây lúc bình thường và lúc cao điểm, tỉ lệ đọc so với ghi, dung lượng sau vài năm.

Ví dụ 10 triệu lượt đọc mỗi ngày: một ngày có 86.400 giây, nên trung bình khoảng 116 request/giây. Giả định cao điểm gấp 5 lần, ta có gần 600 request/giây. Con số này nói rằng chưa cần chia nhỏ database. Cách tính chi tiết ở [Ước lượng tải](/system-design/uoc-luong-tai).

### 3. API

Viết ra 3 đến 5 endpoint cho các chức năng đã chọn. Bước này buộc bạn nói rõ dữ liệu vào và ra, và thường lộ ra yêu cầu còn thiếu: danh sách này phân trang thế nào, gửi lại request thì sao. Xem [Thiết kế API](/system-design/thiet-ke-api).

### 4. Mô hình dữ liệu

Liệt kê bảng, khóa chính và **các câu truy vấn chính**. Cách đọc dữ liệu quyết định index, và quyết định nên dùng loại database nào. Chưa có lý do rõ ràng thì chọn database quan hệ, lý do ở [SQL và NoSQL](/system-design/sql-va-nosql).

### 5. Sơ đồ tổng thể

Vẽ bản **đơn giản nhất chạy đúng**: client, ứng dụng, database. Đi thử một request từ đầu tới cuối trên sơ đồ. Sau đó mới thêm từng thành phần, mỗi lần thêm nói một câu: "tôi thêm cache vì lượt đọc gấp 100 lần lượt ghi".

### 6. Điểm nghẽn

Tự tìm chỗ hỏng trước khi người khác hỏi. Bốn câu để dò:

- Tải tăng 10 lần thì thứ gì quá tải trước?
- Tắt từng ô trên sơ đồ, hệ thống còn làm được gì?
- Request bị gửi hai lần thì sao?
- Có dữ liệu nào bị rất nhiều người đọc hoặc ghi cùng lúc không?

Chọn một hoặc hai chỗ quan trọng nhất để đi sâu. Đi sâu đúng chỗ khó của đề đáng giá hơn lướt qua mọi thứ.

### 7. Đánh đổi

Nói ra cái giá của những gì đã chọn. Mẫu câu dễ dùng: "Tôi chọn A vì yêu cầu là X, chấp nhận mất Y. Nếu Z thay đổi thì tôi đổi sang B".

## Chia 45 phút khi phỏng vấn

| Phút | Việc | Kết quả trên bảng |
|---|---|---|
| 0 đến 5 | Yêu cầu | 3 đến 4 chức năng, 2 đến 3 ràng buộc, danh sách bỏ qua |
| 5 đến 10 | Ước lượng tải | Request mỗi giây, tỉ lệ đọc ghi, dung lượng |
| 10 đến 17 | API và dữ liệu | Vài endpoint, vài bảng |
| 17 đến 27 | Sơ đồ tổng thể | Một request đi trọn từ đầu tới cuối |
| 27 đến 40 | Đi sâu và điểm nghẽn | Một hoặc hai phần khó, giải kỹ |
| 40 đến 45 | Đánh đổi, tổng kết | Hạn chế còn lại, bước tiếp theo |

Vài điều giúp buổi phỏng vấn trôi chảy hơn:

- **Nói ra điều đang nghĩ.** Người phỏng vấn chấm cách bạn lập luận, và chỉ gợi ý được khi biết bạn đang ở đâu.
- **Tự đặt giả định khi không được trả lời,** ghi lại, rồi đi tiếp.
- **Hỏi trước khi đi sâu:** "Phần này tôi định đi vào cách chống bán trùng ghế, có đúng chỗ anh chị quan tâm không?"
- **Không biết thì nói không biết,** rồi nói bạn sẽ tìm hiểu theo hướng nào.

## Lỗi hay gặp

| Lỗi | Vì sao hại | Làm thế nào |
|---|---|---|
| Vẽ sơ đồ ngay từ phút đầu | Giải nhầm bài toán | Chốt yêu cầu trước |
| Kê ra công nghệ thay vì lý do | Không cho thấy bạn hiểu vấn đề | Nói vấn đề trước, công cụ sau |
| Thiết kế cho hàng tỉ người dùng | Phức tạp mà đề không cần | Bám vào con số vừa ước lượng |
| Tính toán quá kỹ | Mất 15 phút cho một con số không đổi quyết định nào | Làm tròn mạnh tay |
| Chỉ nói trường hợp chạy đúng | Bỏ qua phần khó nhất | Luôn hỏi: mất mạng, gửi trùng, máy chết thì sao |
| Bảo vệ thiết kế bằng mọi giá | Gợi ý bị hiểu thành công kích | Coi câu hỏi là yêu cầu mới, xem lại đánh đổi |

## Khi làm dự án thật

Các bước vẫn vậy, khác ở hai điểm. Bạn có số đo thật thay vì giả định, nên hãy lấy từ hệ thống đang chạy, xem [Đo lường](/system-design/do-luong). Và quyết định cần được ghi lại cho người đến sau: bối cảnh, các phương án, chọn gì, hệ quả ra sao. Bản ghi ngắn đó thường gọi là ADR (architecture decision record).

## Luyện tập

Mỗi bài dưới đây có một chỗ khó riêng. Tự làm trong 45 phút rồi mới đọc.

| Bài | Chỗ khó chính |
|---|---|
| [Hệ thống đặt vé](/system-design/dat-ve) | Nhiều người giành cùng một ghế |
| [Rút gọn link](/system-design/url-shortener) | Sinh mã ngắn, đọc rất nhiều |
| [News feed](/system-design/news-feed) | Một bài viết tới hàng triệu người |
| [Ứng dụng chat](/system-design/chat) | Giữ kết nối, đúng thứ tự, không mất tin |
| [Hệ thống thông báo](/system-design/thong-bao) | Dịch vụ ngoài chậm và hay lỗi |
| [Thanh toán](/system-design/thanh-toan) | Không biết request đã thành công hay chưa |

## Tự kiểm tra

<details>
<summary>1. Người phỏng vấn nói "cứ tự giả định" cho mọi câu hỏi. Bạn làm gì?</summary>

Đặt con số hợp lý, viết lên bảng và nói rõ nó ảnh hưởng tới quyết định nào. Ví dụ: "Tôi giả định đọc gấp 100 lần ghi. Nếu ngược lại, phần cache sẽ không còn đáng làm".
</details>

<details>
<summary>2. Vì sao nên vẽ bản đơn giản trước, dù biết chắc sẽ phải thêm cache?</summary>

Bản đơn giản cho thấy bạn hiểu luồng chính, và làm rõ cache được thêm để giải quyết điều gì. Nếu hết giờ, bạn vẫn có một thiết kế trọn vẹn.
</details>

<details>
<summary>3. Ước lượng ra 5 request/giây thì bản thiết kế thay đổi thế nào?</summary>

Một ứng dụng và một database là đủ về tải. Lý do duy nhất để thêm máy lúc này là chịu lỗi. Thời gian còn lại nên dành cho dữ liệu đúng, bảo mật và vận hành.
</details>
