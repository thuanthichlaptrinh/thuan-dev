---
title: "Mở rộng hệ thống"
seoTitle: "Scale dọc và scale ngang, stateless service là gì?"
description: "Tăng sức chịu tải bằng máy mạnh hơn hoặc nhiều máy hơn, và những thứ phải dời khỏi ứng dụng trước khi chạy nhiều bản."
hint: "máy mạnh hơn hay nhiều máy hơn"
group: "scaling"
order: 12
stage: 2
---

## Vấn đề

Trang đặt vé chạy trên một máy. Ngày thường máy rảnh, nhưng đúng 10 giờ mở bán, CPU lên 100%, request xếp hàng và người dùng thấy trang quay mãi. Tệ hơn, nếu máy đó hỏng thì cả trang ngừng bán.

Một máy có hai giới hạn: chỉ chịu được chừng đó tải, và hỏng là mất hết.

## Ý tưởng

Có hai hướng.

- **Scale dọc:** đổi sang máy mạnh hơn, thêm CPU và RAM.
- **Scale ngang:** chạy nhiều bản (instance) của ứng dụng trên nhiều máy, chia request cho chúng.

| | Scale dọc | Scale ngang |
|---|---|---|
| Phải sửa code | Hầu như không | Có, ứng dụng không được giữ trạng thái riêng |
| Giới hạn | Máy lớn nhất mua được | Cao hơn nhiều, tới khi nghẽn ở thứ khác |
| Một máy hỏng | Ngừng cả hệ thống | Các máy còn lại chạy tiếp |
| Thay đổi sức chứa | Thường phải khởi động lại | Thêm bớt máy khi đang chạy |

Scale dọc không phải cách làm tạm bợ. Nó nhanh, không thêm lỗi mới, và thường là bước đúng đầu tiên. Database cũng hay đi theo hướng này trước, vì chia dữ liệu ra nhiều máy khó hơn nhiều so với chia ứng dụng.

Bấm qua từng bước để xem mỗi cách mở rộng giải quyết được gì và vướng ở đâu tiếp theo:

```simulation
mo-rong-he-thong
```

## Stateless: điều kiện để scale ngang

Chạy hai instance thì hai request liên tiếp của một người có thể rơi vào hai máy khác nhau. Nếu máy 1 giữ phiên đăng nhập trong RAM, máy 2 sẽ không biết người đó là ai.

```sequence
u: Người dùng
a: Instance 1
b: Instance 2
u -> a: đăng nhập
a -> a: giữ phiên trong RAM
a --> u: thành công
u -> b: đặt ghế 10
warn b: Không có phiên này, bắt đăng nhập lại
caption: Dữ liệu nằm trong RAM của một instance thì instance khác không thấy.
```

Ứng dụng **stateless** không giữ thứ gì mà request sau cần tới. Mọi trạng thái nằm ở nơi dùng chung, nên instance nào cũng xử lý được mọi request, và tắt một instance không làm mất gì.

```flow
client: Trình duyệt (client) @ 0,1
lb: Load balancer (balancer) @ 1,1
app1*: Instance 1 (service) @ 2,0
app2*: Instance 2 (service) @ 2,1
app3*: Instance 3 (service) @ 2,2
redis: Redis (cache) @ 3,0.5 | phiên
db: PostgreSQL (database) @ 3,1.5 | đơn, ghế
client -> lb
lb -> app1
lb -> app2
lb -> app3
app1 -> redis
app2 -> db
app3 -> db
caption: Các instance giống hệt nhau và không giữ gì riêng, trạng thái nằm ở Redis và database dùng chung.
```

Sơ đồ vẽ gọn: thật ra instance nào cũng nối tới cả Redis lẫn PostgreSQL.

Những thứ hay bị giữ lại trong ứng dụng mà không để ý:

| Đang nằm trong instance | Chuyện gì xảy ra khi có nhiều instance | Dời đi đâu |
|---|---|---|
| Phiên đăng nhập trong RAM | Lúc đăng nhập được, lúc không | Redis, database, hoặc token có chữ ký |
| File người dùng tải lên ổ đĩa | Máy khác không có file | [Object storage](/system-design/cdn-va-object-storage) |
| Cache trong RAM | Mỗi máy giữ một bản, có thể lệch nhau | [Cache dùng chung](/system-design/cache), hoặc TTL ngắn |
| Bộ đếm giới hạn tần suất | Mỗi máy đếm riêng nên tổng bị vượt | Redis, xem [Rate limiting](/system-design/rate-limiting) |
| Khóa bằng mutex trong code | Chỉ khóa được trong một process | Khóa ở database |
| Việc chạy theo giờ (cron) | Chạy một lần trên **mỗi** máy | Tách ra một nơi chạy riêng, hoặc dùng [distributed lock](/system-design/distributed-lock) |

## Cần bao nhiêu instance

Giả sử đo được một instance chịu 300 request/giây mà độ trễ vẫn tốt, và lúc cao điểm có 1.000 request/giây.

- 1.000 / 300 ≈ 3,3, tức là cần ít nhất 4 instance.
- Một instance chết thì còn 3 × 300 = 900 request/giây, không đủ. Vì vậy chạy **5**: hỏng một vẫn còn 1.200.

Con số 300 phải đo, không đoán được. Xem [Đo lường và load test](/system-design/do-luong).

**Autoscaling** tự thêm máy khi tải tăng, nhưng nó cần thời gian để nhận ra tải tăng, bật máy và khởi động ứng dụng. Mở bán vé thì tải tăng trong vài giây, nên phải bật sẵn máy trước giờ đó.

## Nút thắt chuyển chỗ

Thêm instance không làm database mạnh lên. Có khi còn làm nó nghẽn sớm hơn.

Mỗi instance giữ một connection pool. Với pool 20 kết nối, 5 instance đã mở 100 kết nối. PostgreSQL mặc định `max_connections = 100`, trong đó có vài kết nối dành riêng cho quản trị. Instance thứ năm khởi động lên sẽ có lúc không kết nối được.

Các cách xử lý: giảm pool của mỗi instance, đặt một connection pooler như PgBouncer ở giữa, và giảm số truy vấn bằng cache. Khi lượt đọc vẫn quá nhiều thì tính tới [Replication](/system-design/replication).

## Đánh đổi

| Được | Mất |
|---|---|
| Chịu tải cao hơn, thêm bớt máy linh hoạt | Phải có load balancer và nơi giữ trạng thái chung |
| Một máy hỏng không làm sập cả hệ thống | Tìm lỗi khó hơn, log nằm ở nhiều máy |
| Cập nhật phiên bản lần lượt từng máy | Có lúc hai phiên bản cùng chạy, thay đổi database phải tương thích với cả hai |

## Khi nào dùng

- Ứng dụng nghẽn ở CPU hoặc số request đang xử lý, trong khi database còn rảnh.
- Không chấp nhận được việc ngừng dịch vụ khi một máy hỏng. Khi đó cần từ hai instance, kể cả khi tải thấp.
- Muốn cập nhật phiên bản mà không ngừng phục vụ.

## Khi nào chưa cần

- Nút thắt nằm ở database. Thêm instance lúc này làm tình hình tệ hơn.
- Một truy vấn chậm hoặc một đoạn code tốn CPU là thủ phạm. Sửa nó rẻ hơn thêm máy.
- Tải còn thấp và ngừng vài phút để nâng cấp máy là chấp nhận được. Scale dọc là đủ.

Dù chưa chạy nhiều instance, vẫn nên viết ứng dụng stateless ngay từ đầu. Việc này rẻ khi mới viết và tốn kém khi phải sửa lại sau.

## Trong thực tế

- **Kubernetes** có Horizontal Pod Autoscaler: tăng giảm số bản chạy theo CPU hoặc chỉ số bạn chọn.
- **AWS Auto Scaling** cho đặt lịch tăng máy trước, hợp với sự kiện biết trước giờ như mở bán vé.
- **Sticky session** là cách để load balancer luôn gửi một người về cùng một máy. Nó giúp ứng dụng còn giữ phiên trong RAM chạy được, nhưng máy đó chết thì phiên vẫn mất và tải dễ bị lệch.

## Tự kiểm tra

<details>
<summary>1. Ứng dụng chạy tốt với một instance. Thêm instance thứ hai thì người dùng thỉnh thoảng bị đăng xuất. Vì sao?</summary>

Phiên đăng nhập nằm trong RAM của từng instance. Request rơi vào máy không có phiên đó thì bị coi là chưa đăng nhập. Dời phiên ra Redis hoặc dùng token có chữ ký.
</details>

<details>
<summary>2. Một instance chịu 200 request/giây, cao điểm là 700. Cần bao nhiêu instance để hỏng một máy vẫn ổn?</summary>

700 / 200 = 3,5 nên cần 4 để đủ tải. Muốn hỏng một máy vẫn đủ thì chạy 5: còn lại 4 × 200 = 800.
</details>

<details>
<summary>3. Tăng từ 3 lên 10 instance mà throughput không tăng. Nên nhìn vào đâu trước?</summary>

Thứ mà mọi instance cùng dùng, thường nhất là database: số kết nối, CPU, khóa và các truy vấn chậm. Nút thắt nằm ở đó thì thêm instance không giúp gì.
</details>
