---
title: "CAP và consistency"
seoTitle: "Định lý CAP là gì? Hiểu đúng CAP, PACELC, consistency"
description: "Khi mạng giữa các máy đứt, hệ thống phải chọn trả lời sai hay không trả lời, và lúc bình thường vẫn phải chọn nhanh hay mới."
hint: "đúng ngay hay luôn trả lời"
group: "data"
order: 11
stage: 1
---

## Vấn đề

Hệ thống đặt vé chạy ở hai trung tâm dữ liệu, Hà Nội và TP.HCM, mỗi nơi giữ một bản sao dữ liệu. Một chiều, đường cáp giữa hai nơi đứt. Cả hai vẫn chạy, chỉ là không nói chuyện được với nhau.

Một khách ở Hà Nội và một khách ở TP.HCM cùng bấm mua ghế số 10. Mỗi nơi nhìn vào bản sao của mình và thấy ghế còn trống.

```flow
a: Khách Hà Nội (client) @ 0,0 | mua ghế 10
b: Khách TP.HCM (client) @ 2,0 | mua ghế 10
hn*: Hà Nội (database) @ 0,1 | thấy còn trống
hcm*: TP.HCM (database) @ 2,1 | thấy còn trống
a -> hn
b -> hcm
hn <-> hcm: đường cáp bị đứt
caption: Hai nơi không hỏi được nhau. Bán cả hai thì trùng ghế, muốn chắc chắn không trùng thì phải có nơi từ chối khách.
```

Không có đoạn code nào né được tình huống này. Chỉ có thể chọn cách thất bại.

## Ý tưởng

**Định lý CAP** nói về đúng tình huống đó. Ba chữ cái là:

- **Consistency:** mọi lượt đọc thấy kết quả của lượt ghi mới nhất, như thể chỉ có một bản dữ liệu.
- **Availability:** mọi máy còn sống đều trả lời được, không báo lỗi.
- **Partition tolerance:** hệ thống vẫn hoạt động khi mạng giữa các máy bị đứt.

Câu hay được nhắc là "chọn hai trong ba", và câu đó gây hiểu nhầm. Mạng đứt không phải thứ bạn chọn, nó tự xảy ra. Cách nói đúng hơn:

> Khi mạng bị chia cắt, bạn phải chọn giữa consistency và availability. Khi mạng bình thường, CAP không bắt bạn bỏ thứ gì.

Bấm qua từng bước để xem mỗi lựa chọn dẫn tới đâu khi cáp đứt:

```simulation
cap-va-consistency
```

## Hai cách thất bại

| | Chọn consistency (CP) | Chọn availability (AP) |
|---|---|---|
| Khi mạng đứt | Phía thiểu số từ chối phục vụ | Cả hai phía vẫn nhận request |
| Người dùng thấy | "Tạm thời chưa đặt được" | Vẫn đặt được |
| Rủi ro | Mất khách trong lúc sự cố | Dữ liệu hai bên lệch, phải gộp lại sau |
| Hợp với | Bán ghế, số dư, khóa | Giỏ hàng, lượt thích, trạng thái online |

Lựa chọn này theo **từng loại dữ liệu**, không phải cho cả hệ thống. Cùng một trang bán vé, việc đặt ghế nên là CP, còn việc xem mô tả sự kiện nên là AP: hiện mô tả cũ vẫn hơn hiện trang lỗi.

Với AP, "gộp lại sau" là việc phải thiết kế trước. Hai lượt thích ở hai nơi thì cộng lại được. Hai đơn cho cùng một ghế thì không gộp được, phải hủy một đơn và xin lỗi khách.

## Vì sao cần số máy lẻ

Hai trung tâm mất liên lạc thì không bên nào biết bên kia chết hay chỉ đứt mạng. Vì vậy các hệ thống CP thường cần **đa số** đồng ý mới được ghi.

- 3 máy: đa số là 2. Mất 1 máy vẫn chạy.
- 5 máy: đa số là 3. Mất 2 máy vẫn chạy.
- 4 máy: đa số là 3. Cũng chỉ mất được 1 máy, bằng với 3 máy.

Khi mạng bị cắt đôi, nhiều nhất một phía có đa số, nên không bao giờ có hai phía cùng nhận ghi.

## Lúc bình thường vẫn phải chọn

Mạng đứt là chuyện hiếm. Phần lớn thời gian bạn đối mặt với một lựa chọn khác, và **PACELC** bổ sung đúng phần này:

> Nếu có chia cắt (P) thì chọn A hoặc C. Ngược lại (E, else), chọn giữa độ trễ (L, latency) và consistency (C).

Muốn mọi bản sao đều mới thì mỗi lượt ghi phải đợi bản sao ở xa xác nhận. Giả sử một lượt đi về giữa Hà Nội và TP.HCM mất 30 ms, thì mỗi lượt ghi cộng thêm ít nhất 30 ms. Không đợi thì nhanh, nhưng nơi kia có thể đọc phải bản cũ. Đây chính là lựa chọn đồng bộ hay bất đồng bộ ở bài [Replication](/system-design/replication).

## Các mức consistency hay gặp

"Có consistency" không phải chuyện có hoặc không. Ở giữa có nhiều mức:

| Mức | Bảo đảm | Ví dụ khi thiếu nó |
|---|---|---|
| Strong (linearizable) | Ghi xong thì mọi nơi đọc ra giá trị mới | Ghế đã bán vẫn hiện trống với người khác |
| Read-your-writes | Bạn luôn thấy thay đổi của chính mình | Đặt xong mà không thấy đơn |
| Monotonic reads | Đã thấy bản mới thì không thấy lại bản cũ | Tải lại trang, bình luận vừa hiện lại biến mất |
| Causal | Kết quả không xuất hiện trước nguyên nhân | Thấy câu trả lời mà chưa thấy câu hỏi |
| Eventual | Ngừng ghi thì sớm muộn mọi nơi cũng giống nhau | Không nói bao lâu, và không nói thấy gì trong lúc chờ |

Monotonic reads dễ bị bỏ quên. Nó hỏng khi mỗi lượt đọc rơi vào một bản sao khác nhau:

```sequence
u: Khách
r1: Replica 1
r2: Replica 2
u -> r1: xem đơn
r1 --> u: đơn 55 đã xác nhận
u -> r2: tải lại trang
r2 --> u: không có đơn nào
warn r2: Bản sao này chép chậm hơn
caption: Thời gian như chạy lùi. Cho mỗi khách luôn đọc từ cùng một bản sao là đủ để tránh.
```

Phần lớn ứng dụng không cần strong ở mọi nơi. Thường chỉ cần strong ở chỗ ra quyết định, cộng với read-your-writes và monotonic reads ở chỗ hiển thị.

## Quorum: chỉnh bằng con số

Một số kho như Cassandra cho chọn ở từng truy vấn. Có `N` bản sao, ghi phải được `W` bản xác nhận, đọc hỏi `R` bản. Nếu `R + W > N` thì tập máy được đọc luôn chung ít nhất một máy với tập vừa ghi.

Với `N = 3`:

| W | R | R + W | Kết quả |
|---|---|---|---|
| 2 | 2 | 4 | Có máy chung, đọc gặp được bản mới. Chịu được 1 máy chết |
| 1 | 1 | 2 | Nhanh nhất, có thể đọc bản cũ |
| 3 | 1 | 4 | Đọc nhanh, nhưng 1 máy chết là không ghi được |

Quorum giúp nhiều nhưng không tự biến hệ thống thành strong trong mọi tình huống, nhất là khi có hai lượt ghi đồng thời. Đọc kỹ tài liệu của kho bạn dùng.

## Đánh đổi

| Được khi tăng consistency | Mất |
|---|---|
| Code đơn giản, không phải lo dữ liệu cũ | Mỗi lượt ghi hoặc đọc chậm hơn |
| Không phải gộp dữ liệu lệch | Có lúc phải từ chối phục vụ |

## Khi nào dùng

- **Strong:** tiền, tồn kho, bán ghế, cấp quyền, khóa. Sai là mất tiền hoặc mất tin cậy.
- **Yếu hơn:** đếm lượt xem, bảng tin, gợi ý, danh sách sự kiện. Trễ vài giây không ai để ý.

## Khi nào chưa cần

- Bạn có một database và không có replica. Một máy thì không có chia cắt giữa các bản sao, [Transaction và lock](/system-design/transaction-va-lock) là thứ cần hiểu.
- Đang chọn database chỉ dựa vào nhãn "CP" hay "AP". Nhiều kho đổi được theo cấu hình, và nhãn đó không nói gì về lúc mạng bình thường.

## Trong thực tế

- **etcd** và **ZooKeeper** chọn consistency: mất đa số thì ngừng nhận ghi. Vì vậy chúng hợp để giữ cấu hình và làm khóa.
- **DynamoDB** mặc định đọc kiểu eventual, và cho yêu cầu đọc strong ở từng lượt gọi.
- **DNS** là hệ thống eventual mà ai cũng dùng: đổi bản ghi xong phải đợi hết TTL thì mọi nơi mới thấy.

Đừng nhầm chữ C trong CAP với chữ C trong ACID. Trong ACID, nó nghĩa là ràng buộc của database luôn được giữ. Trong CAP, nó nghĩa là các bản sao trông như một bản duy nhất.

## Tự kiểm tra

<details>
<summary>1. "Hệ thống của tôi chọn CA" nghĩa là gì, và sai ở đâu?</summary>

Ý người nói là vừa nhất quán vừa luôn trả lời, bỏ qua chia cắt mạng. Nhưng hệ thống nhiều máy không bỏ qua được việc mạng đứt. Khi nó xảy ra, hệ thống vẫn phải rơi vào một trong hai phía.
</details>

<details>
<summary>2. Có 5 bản sao, muốn đọc luôn gặp bản vừa ghi và chịu được 2 máy chết. Chọn W và R bao nhiêu?</summary>

W = 3 và R = 3. Tổng là 6, lớn hơn 5 nên luôn có máy chung. Mất 2 máy vẫn còn 3 máy để đủ cho cả ghi lẫn đọc.
</details>

<details>
<summary>3. Trong hệ thống đặt vé, việc nào nên từ chối phục vụ khi mạng đứt, việc nào nên tiếp tục?</summary>

Bán ghế nên từ chối ở phía không có đa số, vì bán trùng không gộp lại được. Xem danh sách và mô tả sự kiện nên tiếp tục, vì thông tin cũ vài phút vẫn có ích.
</details>
