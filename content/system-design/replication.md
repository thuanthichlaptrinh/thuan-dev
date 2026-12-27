---
title: "Replication"
seoTitle: "Replication là gì? Read replica và replication lag"
description: "Giữ nhiều bản sao của database để chia bớt lượt đọc và có máy thay thế khi máy chính hỏng, đổi lại bản sao có thể trễ."
hint: "nhiều bản sao của database"
group: "data"
order: 9
stage: 1
---

## Vấn đề

Database chạy trên một máy. Hai chuyện sẽ xảy ra:

- **Quá nhiều lượt đọc.** Truy vấn đã có index, cache đã dùng, mà CPU của database vẫn đầy vì hàng nghìn người xem sự kiện cùng lúc.
- **Máy hỏng.** Ổ đĩa chết lúc nửa đêm. Bản sao lưu gần nhất từ hôm qua, nên mọi đơn của hôm nay biến mất, và mất hàng giờ để khôi phục.

## Ý tưởng

Chạy thêm vài máy, mỗi máy giữ một bản sao đầy đủ và liên tục cập nhật theo máy chính.

```flow
app: Ứng dụng (service) @ 0,1
primary*: Primary (database) @ 1,1 | nhận mọi lượt ghi
r1: Replica 1 (database) @ 2,0 | chỉ đọc
r2: Replica 2 (database) @ 2,2 | chỉ đọc
app -> primary: ghi
app.top -> r1.left: đọc
app.bottom -> r2.left: đọc
primary.right --> r1.bottom: chép
primary.right --> r2.top
caption: Ghi đi vào một nơi duy nhất, rồi được chép sang các bản sao. Lượt đọc chia cho nhiều máy.
```

- **Primary** (còn gọi là leader) nhận mọi lượt ghi.
- **Replica** (còn gọi là follower) chép lại và phục vụ lượt đọc.

Chỉ một nơi nhận ghi nên không có chuyện hai máy cùng sửa một ghế theo hai cách khác nhau.

Bấm qua từng bước để xem replica giải quyết được gì và gây ra chuyện gì mới:

```simulation
replication
```

## Chép bằng cách nào

Mọi database quan hệ phổ biến đều ghi nhật ký thay đổi trước khi sửa dữ liệu thật. PostgreSQL gọi nhật ký này là **WAL**. Replica nhận dòng nhật ký đó và làm lại đúng những thay đổi ấy, theo đúng thứ tự.

Primary có đợi replica không? Có hai lựa chọn:

| | Bất đồng bộ | Đồng bộ |
|---|---|---|
| Commit xong khi | Primary ghi xong | Ít nhất một replica cũng đã nhận |
| Tốc độ ghi | Nhanh | Chậm hơn, cộng thêm thời gian đi về giữa hai máy |
| Primary cháy ngay sau commit | Có thể mất vài thay đổi cuối | Không mất |
| Replica chết | Không ảnh hưởng | Có thể chặn mọi lượt ghi |

PostgreSQL mặc định là bất đồng bộ. Khi dùng đồng bộ, người ta thường chạy ít nhất hai replica và chỉ đòi một trong số đó xác nhận, để một replica hỏng không làm dừng việc bán vé.

## Replication lag

Chép bất đồng bộ nghĩa là replica luôn chậm hơn primary một chút. Bình thường chỉ vài phần nghìn giây. Khi ghi dồn dập hoặc replica đang chạy một truy vấn nặng, độ trễ có thể lên nhiều giây.

Người dùng nhận ra nó như thế này:

```sequence
u: Khách
app: Ứng dụng
p: Primary
r: Replica
u -> app: đặt ghế 10
app -> p: ghi đơn 55
p --> app: xong
app --> u: đặt thành công
u -> app: xem đơn của tôi
app -> r: đọc đơn của khách
r --> app: chưa có đơn nào
warn p,r: Bản sao chưa kịp nhận đơn 55
caption: Khách vừa đặt xong, mở lại thì không thấy đơn, và rất có thể sẽ đặt lần nữa.
```

Dữ liệu không mất, chỉ là tới trễ. Nhưng với khách thì trông như hệ thống nuốt mất đơn.

## Đọc được thứ mình vừa ghi

Bảo đảm cần có ở đây tên là **read-your-writes**: người vừa ghi phải thấy ngay thay đổi của mình, còn người khác thấy trễ một chút cũng được. Vài cách làm, từ dễ tới khó:

1. **Dữ liệu của chính mình thì đọc từ primary.** "Đơn của tôi" đọc primary, "danh sách sự kiện" đọc replica. Đơn giản và thường là đủ.
2. **Vừa ghi xong thì đọc primary một lúc.** Sau khi khách đặt vé, trong 10 giây tiếp theo mọi lượt đọc của khách đó đi vào primary. Con số 10 giây phải lớn hơn độ trễ thường gặp.
3. **Nhớ vị trí nhật ký.** Lưu vị trí WAL sau khi ghi, và chỉ đọc ở replica nào đã chép tới vị trí đó.

```sql
-- trên primary, sau khi commit
SELECT pg_current_wal_lsn();            -- ví dụ 0/3000060

-- trên replica, trước khi đọc
SELECT pg_last_wal_replay_lsn() >= '0/3000060'::pg_lsn;
```

Còn một quy tắc không có ngoại lệ: **đọc để quyết định ghi thì phải đọc ở primary**, trong cùng transaction với lượt ghi. Kiểm tra ghế trống bằng replica là tự mở lại lỗi bán trùng ở bài [Transaction và lock](/system-design/transaction-va-lock).

## Khi primary hỏng

Một replica được đưa lên làm primary mới. Việc này gọi là **failover**, và nghe đơn giản hơn thực tế:

- **Làm sao biết primary chết thật?** Có thể chỉ mạng giữa hai máy bị đứt. Đợi lâu thì ngừng bán lâu, vội quá thì chuyển nhầm.
- **Split brain:** primary cũ vẫn sống và vẫn nhận ghi, trong khi máy mới cũng nhận ghi. Hai bên phân nhánh, rất khó gộp lại. Phải chắc chắn máy cũ không nhận ghi được nữa trước khi đưa máy mới lên.
- **Mất dữ liệu:** nếu chép bất đồng bộ, những đơn cuối chưa kịp chép sẽ không có ở primary mới.

PostgreSQL không tự failover. Người ta dùng thêm công cụ như Patroni, hoặc dịch vụ database của nhà cung cấp cloud đã lo sẵn phần này. Dù dùng gì, hãy tập failover trước khi cần tới nó.

## Đánh đổi

| Được | Mất |
|---|---|
| Lượt đọc chia ra nhiều máy | Có thể đọc phải dữ liệu cũ |
| Có máy sẵn sàng thay khi primary hỏng | Thêm máy, thêm việc theo dõi độ trễ |
| Chạy báo cáo nặng trên replica, không đụng tới việc bán vé | Lượt ghi **không** nhanh hơn, vì mọi máy đều phải ghi lại đủ mọi thay đổi |

## Khi nào dùng

- Cần sống sót khi một máy hỏng. Lý do này đúng cả với hệ thống nhỏ.
- Đọc nhiều hơn ghi, và đã tối ưu truy vấn cùng [Cache](/system-design/cache).
- Có truy vấn báo cáo dài, cần tách khỏi database đang phục vụ khách.

## Khi nào chưa cần

- Nghẽn ở lượt ghi. Replica không giúp gì, xem [Sharding](/system-design/sharding).
- Truy vấn chậm vì thiếu index. Thêm máy chỉ làm nó chậm ở nhiều nơi hơn.
- Dùng replica thay cho sao lưu. Ai đó lỡ `DELETE` cả bảng thì lệnh đó cũng được chép sang mọi bản sao ngay lập tức. Vẫn cần sao lưu riêng.

## Trong thực tế

Theo dõi độ trễ và đặt cảnh báo. Trên primary của PostgreSQL:

```sql
SELECT application_name, state, replay_lag
FROM pg_stat_replication;
```

- Nhiều framework cho khai báo riêng kết nối đọc và kết nối ghi, rồi tự chọn theo loại truy vấn. Kiểm tra xem nó xử lý lượt đọc ngay sau khi ghi ra sao.
- Ngoài mô hình một primary còn có **multi-leader** (nhiều nơi nhận ghi) và **leaderless** (ghi vào nhiều máy, đọc từ nhiều máy, như Cassandra). Cả hai phải trả lời câu hỏi khó: hai nơi cùng sửa một dữ liệu thì theo bên nào? Xem [CAP và consistency](/system-design/cap-va-consistency).

## Tự kiểm tra

<details>
<summary>1. Thêm 5 replica có giúp chịu được nhiều lượt đặt vé hơn không?</summary>

Gần như không. Mỗi lượt đặt vẫn phải ghi vào primary. Replica chỉ giúp gián tiếp, bằng cách lấy bớt lượt đọc khỏi primary.
</details>

<details>
<summary>2. Khách đặt vé xong không thấy đơn trong "Đơn của tôi". Sửa thế nào đơn giản nhất?</summary>

Cho trang "Đơn của tôi" đọc từ primary. Trang này ít người xem hơn nhiều so với danh sách sự kiện, nên không làm primary quá tải.
</details>

<details>
<summary>3. Đã có replica, vì sao vẫn cần sao lưu?</summary>

Replica chép mọi thay đổi, kể cả thay đổi sai. Xóa nhầm dữ liệu thì mọi bản sao cũng mất theo. Sao lưu cho phép quay về thời điểm trước đó.
</details>
