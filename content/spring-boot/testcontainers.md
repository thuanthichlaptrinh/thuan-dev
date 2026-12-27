---
title: "Test với Testcontainers"
seoTitle: "Testcontainers và Spring Boot: test với PostgreSQL thật"
description: "Chạy test trên PostgreSQL thật trong một container tự bật tự tắt, và viết được test cho 100 người cùng giành một ghế."
hint: "test với database thật"
group: "spring"
order: 3
stage: 0
---

## Vấn đề

Luật "mỗi ghế chỉ có một đơn chưa hủy" được giữ bằng một index của PostgreSQL:

```sql
CREATE UNIQUE INDEX uq_bookings_active_seat
    ON bookings (seat_id) WHERE cancelled_at IS NULL;
```

Nhiều dự án test bằng **H2**, một database nhỏ chạy trong bộ nhớ, cho nhanh. H2 không hiểu phần `WHERE` ở trên, kể cả khi bật chế độ giả lập PostgreSQL. Bạn có hai lựa chọn, cả hai đều tệ: bỏ index đó trong test, tức là không test đúng thứ quan trọng nhất, hoặc bỏ nó ở bản thật.

Giả lập repository bằng mock còn xa hơn nữa: test chỉ xác nhận rằng code gọi đúng method bạn vừa bảo nó gọi.

## Ý tưởng

Dùng **đúng loại database sẽ chạy thật**. Testcontainers bật PostgreSQL trong Docker khi test bắt đầu, đưa địa chỉ cho ứng dụng, rồi xóa khi test xong. Không ai phải cài đặt hay dọn dẹp gì.

```sequence
test: Test
tc: Testcontainers
pg: PostgreSQL
app: Ứng dụng
test -> tc: bắt đầu
tc -> pg: bật container
tc -> app: đưa địa chỉ kết nối
app -> pg: Flyway tạo bảng
test -> app: đặt ghế A10
app -> pg: INSERT, UPDATE
app --> test: kết quả
caption: Test đi qua đúng migration, đúng ràng buộc và đúng database như bản thật.
```

Nhờ vậy, mỗi lần chạy test cũng là một lần chạy thử toàn bộ [migration](/spring-boot/flyway-migration).

## Cài đặt

Cần Docker đang chạy. Thêm ba dependency với `scope` là `test`: `spring-boot-testcontainers`, `testcontainers-junit-jupiter` và `testcontainers-postgresql`. Spring Boot đã chọn sẵn phiên bản. Rồi khai báo container một lần cho cả dự án:

```java
// TestcontainersConfiguration.java
@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgres() {
        return new PostgreSQLContainer("postgres:18");
    }
}
```

`@ServiceConnection` lấy địa chỉ, tên và mật khẩu của container rồi thay cho cấu hình kết nối của ứng dụng. Ghi rõ phiên bản trùng với máy chủ thật, đừng dùng `latest`.

## Test đầu tiên: ràng buộc của database

```java
// BookingConstraintTest.java
@DataJpaTest
@Import(TestcontainersConfiguration.class)
class BookingConstraintTest {

    @Autowired EventRepository events;
    @Autowired SeatRepository seats;
    @Autowired JdbcClient jdbc;

    @Test
    void databaseRejectsSecondActiveBooking() {
        Event event = events.save(new Event("Đêm nhạc", Instant.now()));
        long seatId = seats.saveAndFlush(new Seat(event, "A10", 500_000)).getId();
        String insert = "INSERT INTO bookings (user_id, seat_id) VALUES (?, ?)";

        jdbc.sql(insert).params(1, seatId).update();

        assertThatThrownBy(() -> jdbc.sql(insert).params(2, seatId).update())
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
```

`@DataJpaTest` chỉ bật phần làm việc với database nên khởi động nhanh hơn `@SpringBootTest`. Mỗi test chạy trong một transaction rồi tự hủy, nên các test không để lại dữ liệu cho nhau.

## Test 100 người giành một ghế

Đây là test đáng viết nhất của hệ thống đặt vé. Service cần kiểm tra:

```java
// BookingService.java
@Service
public class BookingService {

    private final SeatRepository seats;
    private final JdbcClient jdbc;

    public BookingService(SeatRepository seats, JdbcClient jdbc) {
        this.seats = seats;
        this.jdbc = jdbc;
    }

    @Transactional
    public void book(long userId, long seatId) {
        if (seats.markSold(seatId) == 0) {
            throw new SeatTakenException(seatId);
        }
        jdbc.sql("INSERT INTO bookings (user_id, seat_id) VALUES (:userId, :seatId)")
                .param("userId", userId)
                .param("seatId", seatId)
                .update();
    }
}
```

```java
// SeatRepository.java
public interface SeatRepository extends JpaRepository<Seat, Long> {

    @Modifying
    @Query("update Seat s set s.status = 'SOLD' where s.id = :id and s.status = 'AVAILABLE'")
    int markSold(long id);
}
```

Đây là cách "gộp kiểm tra và ghi" trong bài [Transaction và lock](/system-design/transaction-va-lock). `SeatTakenException` là một `RuntimeException` bình thường. Còn đây là test:

```java
// BookingConcurrencyTest.java
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class BookingConcurrencyTest {

    @Autowired BookingService bookings;
    @Autowired EventRepository events;
    @Autowired SeatRepository seats;
    @Autowired JdbcClient jdbc;

    @BeforeEach
    void cleanDatabase() {
        jdbc.sql("TRUNCATE bookings, seats, events").update();
    }

    @Test
    void onlyOneOf100RequestsGetsTheSeat() throws Exception {
        Event event = events.save(new Event("Đêm nhạc", Instant.now().plusSeconds(3600)));
        long seatId = seats.save(new Seat(event, "A10", 500_000)).getId();

        AtomicInteger sold = new AtomicInteger();
        AtomicInteger rejected = new AtomicInteger();
        CountDownLatch start = new CountDownLatch(1);

        try (ExecutorService pool = Executors.newFixedThreadPool(100)) {
            for (int i = 1; i <= 100; i++) {
                long userId = i;
                pool.submit(() -> {
                    start.await(); // chờ hiệu lệnh để cùng xuất phát
                    try {
                        bookings.book(userId, seatId);
                        sold.incrementAndGet();
                    } catch (SeatTakenException e) {
                        rejected.incrementAndGet();
                    }
                    return null;
                });
            }
            start.countDown();
        } // chờ mọi luồng xong

        assertThat(sold).hasValue(1);
        assertThat(rejected).hasValue(99);
    }
}
```

Đếm cả hai con số. Nếu chỉ kiểm tra `sold`, 99 request còn lại có thể hỏng vì lý do khác mà bạn không biết.

Hãy thử thay `book` bằng cách đọc trạng thái trước rồi mới ghi, và bỏ index duy nhất đi. Trong một lần chạy thử, **10 người cùng mua được một ghế**. Con số đó không ngẫu nhiên: connection pool mặc định có 10 kết nối, nên 10 transaction đầu tiên cùng đọc thấy ghế còn trống.

## Bẫy `@Transactional` trong test

Nhiều người gắn `@Transactional` lên class test để dữ liệu tự biến mất sau mỗi test. Với test ở trên, làm vậy là **cả 100 request đều thất bại**.

Lý do: ghế được tạo trong transaction của test và chưa commit. 100 luồng kia dùng kết nối khác nên không thấy ghế nào cả.

`@Transactional` trong test còn giấu lỗi theo chiều ngược lại: code trong test luôn có sẵn transaction, nên service quên `@Transactional` vẫn chạy trót lọt.

| Loại test | Dọn dữ liệu bằng |
|---|---|
| Một luồng, chỉ kiểm tra truy vấn | Tự hủy transaction, như `@DataJpaTest` |
| Nhiều luồng, hoặc gọi qua HTTP | `TRUNCATE` trước mỗi test |

Dọn **trước** mỗi test tốt hơn dọn sau. Test hỏng thì dữ liệu vẫn còn để bạn xem.

## Giữ cho test nhanh

Phần tốn thời gian là bật container và khởi động Spring, không phải chạy từng test.

- **Dùng chung cấu hình.** Spring giữ lại ứng dụng đã khởi động và dùng tiếp cho các class test có cấu hình giống hệt. Mỗi class tự thêm một `@MockitoBean` hay một thuộc tính riêng là phải khởi động lại, kèm một container mới.
- **Phần nào không cần database thì đừng bật database.** Quy tắc tính tiền, kiểm tra 1 đến 4 ghế nên test bằng Java thuần, chạy trong vài mili giây.

Tỉ lệ hợp lý là nhiều test Java thuần cho quy tắc, ít test với database cho truy vấn, ràng buộc và tranh chấp.

## Đánh đổi

| Được | Mất |
|---|---|
| Lỗi SQL, ràng buộc, khóa lộ ra ngay trong test | Cần Docker trên máy và trên CI |
| Kiểm tra luôn migration | Khởi động chậm hơn H2 vài giây |
| Không ai phải cài database để chạy test | Lần đầu phải tải image |

## Khi nào dùng

- Truy vấn tự viết, ràng buộc, migration, transaction và khóa.
- Thành phần khác có hành vi riêng, như Redis hay Kafka.

## Khi nào chưa cần

- Quy tắc nghiệp vụ không chạm database.
- Dịch vụ của bên thứ ba như cổng thanh toán. Không có container của họ để bật, hãy dùng một máy chủ HTTP giả như WireMock.

## Trong thực tế

- **GitHub Actions** với máy ảo Linux có sẵn Docker, nên test chạy được mà không cần cấu hình thêm.
- **Chạy ứng dụng trên máy mình** cũng dùng lại được cấu hình này: viết một class `main` trong thư mục test, gọi `SpringApplication.from(TicketingApplication::main).with(TestcontainersConfiguration.class).run(args)`. Ứng dụng khởi động kèm sẵn một database.
- Testcontainers có bản cho **Node.js**, **Python**, **Go**, **.NET** và nhiều ngôn ngữ khác, cách dùng tương tự.

## Tự kiểm tra

<details>
<summary>1. Test với H2 đều xanh. Kể một lỗi vẫn có thể xảy ra trên PostgreSQL.</summary>

Migration dùng cú pháp mà H2 không có, nên bạn phải viết riêng một bản cho test và bản thật không được kiểm tra. Ngoài ra, cách khóa dòng và các mức cô lập cũng khác nhau, nên test tranh chấp trên H2 không nói lên điều gì về PostgreSQL.
</details>

<details>
<summary>2. Vì sao test 100 người cần `CountDownLatch`?</summary>

Không có nó, luồng đầu có thể đặt xong trước khi luồng thứ hai kịp bắt đầu. Khi đó các request chạy lần lượt, và code sai vẫn qua được test.
</details>

<details>
<summary>3. Test tranh chấp chạy xanh một lần. Đã chắc là code đúng chưa?</summary>

Chưa. Test chỉ cho thấy lần đó không có lỗi. Hãy cố ý viết bản sai và xem test có đỏ không. Test chưa từng đỏ thì chưa biết nó có bắt được lỗi hay không. Chốt chặn chắc chắn nhất vẫn là ràng buộc trong database.
</details>
