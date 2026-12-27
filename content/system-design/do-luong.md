---
title: "Đo lường và load test"
seoTitle: "Đo hiệu năng: p95, throughput và load test bằng k6"
description: "Biết hệ thống chịu được bao nhiêu và nghẽn ở đâu bằng con số đo được, trước khi quyết định thêm bất cứ thứ gì."
hint: "đo trước, tối ưu sau"
group: "scaling"
order: 17
stage: 2
---

## Vấn đề

"Trang chậm quá, thêm Redis đi." Thêm xong vẫn chậm, vì chỗ chậm thật ra là một truy vấn thiếu index ở API khác. Mất một tuần, có thêm một thành phần phải vận hành, và vấn đề còn nguyên.

Không đo thì mọi tối ưu đều là đoán. Bạn cần trả lời được ba câu:

1. Hiện tại nhanh hay chậm, với bao nhiêu phần trăm người dùng?
2. Tải tăng tới đâu thì bắt đầu hỏng?
3. Khi hỏng, cái gì hỏng trước?

## Ý tưởng

Thu số liệu ở từng thành phần, tạo tải giống thật, rồi tìm thành phần chạm giới hạn đầu tiên. Đó là **nút thắt**. Sửa chỗ khác không làm hệ thống nhanh hơn.

```flow
k6: k6 (client) @ 0,0.5 | tạo tải
app: Ứng dụng (service) @ 1,0.5 | CPU 30%
pool*: Database (database) @ 2,0.5 | CPU 98%
metric: Prometheus (storage) @ 1,1.5 | độ trễ, lỗi, CPU
k6 -> app: 400 req/s
app -> pool: truy vấn
app --> metric
pool.bottom --> metric.right
caption: Ứng dụng còn rảnh mà database đã kín, nên thêm instance ứng dụng không giúp gì.
```

Bấm từng bước để đi từ đoán mò tới tìm đúng nút thắt:

```simulation
do-luong
```

## Đo cái gì

Với mỗi API, ba con số cho biết người dùng đang thấy gì:

- **Rate:** bao nhiêu request mỗi giây.
- **Errors:** bao nhiêu phần trăm bị lỗi.
- **Duration:** mất bao lâu, xem theo phân vị.

Với mỗi tài nguyên (CPU, RAM, đĩa, connection pool), ba con số khác cho biết nó sắp kín chưa:

- **Utilization:** đang dùng bao nhiêu phần trăm.
- **Saturation:** có bao nhiêu việc phải xếp hàng chờ.
- **Errors:** lỗi của chính tài nguyên đó.

Saturation thường báo sớm nhất. Ví dụ số request đang chờ một kết nối database lớn hơn 0 trong thời gian dài là dấu hiệu nên xem lại ngay.

### Vì sao không dùng trung bình

99 request mất 10 ms và 1 request mất 5 giây. Trung bình là (99 × 10 + 5.000) / 100 ≈ 60 ms, nhìn rất ổn. Nhưng có người vừa chờ 5 giây.

**p95 = 200 ms** nghĩa là 95% request xong trong 200 ms, 5% còn lại lâu hơn. Nên theo dõi p50 (người dùng điển hình), p95 và p99 (nhóm xui nhất).

Đừng nghĩ 5% là ít. Nếu một trang gọi 5 API độc lập, mỗi API có 5% khả năng chậm, thì khả năng trang gặp ít nhất một cái chậm là 1 − 0,95⁵ ≈ 23%.

**Không lấy trung bình của các p95.** Instance 1 có p95 là 100 ms, instance 2 là 900 ms thì p95 chung không phải 500 ms. Muốn gộp phải có phân bố gốc, vì vậy các công cụ như Prometheus lưu dạng histogram.

## Hai phép tính nên nhớ

**Định luật Little:** số request đang được xử lý cùng lúc = số request mỗi giây × thời gian xử lý một request.

- 100 request/giây, mỗi request 0,2 giây: trung bình có 20 request đang xử lý.
- Cùng 100 request/giây mà database chậm đi, mỗi request mất 2 giây: 200 request cùng lúc. Lượng người vào không đổi, nhưng thread và kết nối cạn.

Tính ngược lại cũng được: pool có 10 kết nối, mỗi truy vấn giữ kết nối 100 ms, thì tối đa 10 / 0,1 = 100 truy vấn mỗi giây.

**Càng gần kín càng chậm rất nhanh.** Trong mô hình hàng đợi đơn giản nhất (một chỗ phục vụ, request tới ngẫu nhiên), thời gian chờ và xử lý gấp 1 / (1 − mức sử dụng) lần thời gian xử lý thuần:

| Mức sử dụng | Chậm gấp |
|---|---|
| 50% | 2 lần |
| 80% | 5 lần |
| 90% | 10 lần |
| 95% | 20 lần |

Hệ thống thật phức tạp hơn, nhưng hình dạng thì giống: gần như không đổi trong một thời gian dài rồi vọt lên. Vì vậy đừng lên kế hoạch cho CPU chạy đều ở 95%.

## Load test

Kịch bản k6 dưới đây giữ đúng 100 request mỗi giây trong 2 phút, và báo không đạt nếu p95 quá 200 ms hoặc lỗi quá 1%:

```javascript
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  scenarios: {
    xem_su_kien: {
      executor: 'constant-arrival-rate',
      rate: 100,
      timeUnit: '1s',
      duration: '2m',
      preAllocatedVUs: 50,
      maxVUs: 300,
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<200'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const id = Math.floor(Math.random() * 1000) + 1;
  const res = http.get(`http://localhost:8080/api/events/${id}`);
  check(res, { 'trả về 200': (r) => r.status === 200 });
}
```

```bash
k6 run xem-su-kien.js
```

`constant-arrival-rate` gửi theo nhịp cố định, không chờ request trước xong. Điều này quan trọng. Nếu dùng một số người ảo cố định, mỗi người gửi xong mới gửi tiếp, thì khi server chậm đi công cụ cũng tự gửi ít đi, và kết quả đẹp hơn thực tế. Người dùng thật không đợi nhau như vậy.

Bốn kiểu nên biết:

| Kiểu | Làm gì | Trả lời câu hỏi |
|---|---|---|
| Load | Giữ mức tải dự kiến | Ngày thường có ổn không |
| Stress | Tăng dần tới khi hỏng | Giới hạn ở đâu, hỏng thế nào |
| Spike | Tăng vọt trong vài giây | Lúc mở bán có chịu nổi không |
| Soak | Tải vừa, chạy nhiều giờ | Có rò rỉ bộ nhớ hay kết nối không |

### Để kết quả đáng tin

- Dữ liệu nhiều như thật. Bảng 100 dòng thì truy vấn nào cũng nhanh.
- Gọi nhiều id khác nhau. Chỉ gọi một id thì bạn đang đo cache.
- Chạy công cụ tạo tải ở máy khác. Chung máy thì hai bên giành CPU của nhau.
- Bỏ qua phút đầu, vì cache và connection pool chưa đầy.
- Mỗi lần chỉ đổi **một** thứ, đo trước và sau, chạy lại vài lần.

Không load test hệ thống đang phục vụ người dùng, hoặc dịch vụ của bên thứ ba, khi chưa được đồng ý.

## Tìm nút thắt

Khi p95 vượt mức, đi từ ngoài vào trong:

1. **CPU ứng dụng kín?** Xem profiler để biết hàm nào tốn. Nếu code đã ổn thì thêm instance.
2. **CPU rảnh mà vẫn chậm?** Ứng dụng đang chờ. Xem số request chờ connection pool.
3. **Database kín?** Tìm truy vấn tốn nhất và chạy `EXPLAIN ANALYZE`. Xem [Database và index](/system-design/database-va-index).
4. **Database rảnh mà truy vấn vẫn chờ?** Thường là chờ khóa. Xem [Transaction và lock](/system-design/transaction-va-lock).
5. **Chờ dịch vụ ngoài?** Đặt timeout, hoặc chuyển sang xử lý sau.

Sửa xong một nút thắt thì nút khác lộ ra. Dừng lại khi đạt mục tiêu, không phải khi hết thứ để tối ưu.

## Đánh đổi

| Được | Mất |
|---|---|
| Biết chắc nên sửa ở đâu | Tốn công dựng môi trường và dữ liệu giống thật |
| Phát hiện giới hạn trước người dùng | Số đo ở máy cá nhân không suy thẳng ra được cho máy chủ thật |
| Chứng minh được thay đổi có tác dụng | Thu số liệu cũng tốn CPU, băng thông và chỗ lưu |

## Khi nào dùng

- Trước và sau mỗi thay đổi nhằm tăng hiệu năng.
- Trước một sự kiện biết chắc tải sẽ cao, như giờ mở bán.
- Số liệu cơ bản (rate, errors, duration) thì nên có ngay từ ngày đầu chạy thật.

## Khi nào chưa cần

- Load test lớn cho một tính năng chưa chắc có người dùng.
- Tối ưu một API đã đạt mục tiêu. 50 ms xuống 30 ms không ai nhận ra, còn code thì khó đọc hơn.

## Trong thực tế

- **Prometheus** thu số liệu, **Grafana** vẽ biểu đồ. Đây là cặp tự cài hay gặp nhất.
- **PostgreSQL** có extension `pg_stat_statements`: liệt kê truy vấn nào tốn tổng thời gian nhiều nhất.
- **k6**, **Gatling**, **Locust** và **JMeter** là các công cụ tạo tải phổ biến.
- Khi đã có số đo, bước tiếp theo là đặt mục tiêu và cảnh báo. Xem [SLO và giám sát](/system-design/slo-va-giam-sat).

## Tự kiểm tra

<details>
<summary>1. API nhận 50 request/giây, mỗi request mất 400 ms. Trung bình có bao nhiêu request đang xử lý?</summary>

50 × 0,4 = 20 request.
</details>

<details>
<summary>2. CPU của ứng dụng là 15%, database cũng 15%, nhưng p95 lên 3 giây. Có thể do đâu?</summary>

Request đang chờ chứ không phải đang tính: hết kết nối trong pool, chờ khóa ở database, hoặc chờ một dịch vụ bên ngoài. Xem số request đang chờ pool và các truy vấn đang bị khóa.
</details>

<details>
<summary>3. Load test với 50 người ảo cho kết quả tốt, nhưng khi mở bán vẫn sập. Test sai ở đâu?</summary>

Có thể do 50 người ảo gửi xong mới gửi tiếp, nên server chậm thì tải tự giảm. Lúc mở bán, người mới vẫn vào đều dù server chậm. Hãy dùng kịch bản giữ nhịp gửi cố định, tăng vọt trong vài giây, và dữ liệu giống thật.
</details>
