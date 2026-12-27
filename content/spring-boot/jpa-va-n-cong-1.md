---
title: "JPA và lỗi N+1"
seoTitle: "JPA, Hibernate và lỗi N+1 query: cách phát hiện và sửa"
description: "JPA tự viết SQL giúp bạn, nên cũng tự viết 21 câu ở chỗ chỉ cần 1. Cách nhìn thấy điều đó, ba cách sửa và những bẫy hay gặp."
hint: "thấy được SQL mà JPA sinh ra"
group: "spring"
order: 1
stage: 0
---

## Vấn đề

Trang quản trị liệt kê 20 sự kiện, kèm số ghế của mỗi sự kiện. Code rất ngắn:

```java
for (Event event : events.findAll()) {
    System.out.println(event.getName() + ": " + event.getSeats().size());
}
```

Trên máy bạn, nó chạy tức thì. Lên thật, trang mất vài giây. Đoạn code không có câu SQL nào nên cũng không có gì trông đáng ngờ. Nhưng database nhận được **21 câu truy vấn**:

```sql
SELECT id, name, starts_at FROM events;            -- 1 câu lấy 20 sự kiện
SELECT id, label, price, status FROM seats WHERE event_id = 1;
SELECT id, label, price, status FROM seats WHERE event_id = 2;
-- ... thêm 18 câu nữa
```

Đó là lỗi **N+1**: một câu lấy danh sách, rồi mỗi phần tử thêm một câu. Nếu mỗi lượt đi về database mất 2 ms thì 21 câu là 42 ms. Danh sách 1.000 dòng thì riêng thời gian chờ đã là 2 giây.

## Ý tưởng

JPA là chuẩn của Java để làm việc với bảng như làm việc với object. **Hibernate** là thư viện hiện thực chuẩn đó, và **Spring Data JPA** giúp bạn khỏi viết phần lặp lại. Bạn gọi method, Hibernate viết SQL.

Cái giá là SQL bị giấu đi. Vì vậy có một quy tắc: **dùng JPA thì phải nhìn SQL nó sinh ra.** Bạn vẫn cần biết SQL, chỉ là đỡ phải gõ.

## Entity: một class ứng với một bảng

```java
// Event.java
@Entity
@Table(name = "events")
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private Instant startsAt;

    @OneToMany(mappedBy = "event")
    private List<Seat> seats = new ArrayList<>();

    protected Event() {} // JPA cần constructor rỗng

    public Event(String name, Instant startsAt) {
        this.name = name;
        this.startsAt = startsAt;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public List<Seat> getSeats() { return seats; }
    public void rename(String name) { this.name = name; }
}
```

```java
// Seat.java
@Entity
@Table(name = "seats")
public class Seat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id")
    private Event event;

    private String label;
    private long price;
    private String status = "AVAILABLE";

    protected Seat() {}

    public Seat(Event event, String label, long price) {
        this.event = event;
        this.label = label;
        this.price = price;
    }

    public Long getId() { return id; }
}
```

`mappedBy` nói rằng khóa ngoại nằm ở phía `Seat`. Danh sách `seats` chỉ là cách nhìn từ phía bên kia.

**Lazy** nghĩa là chưa cần thì chưa lấy. `event.getSeats()` lúc đầu chỉ là một chỗ giữ sẵn, chạm vào nó thì Hibernate mới chạy truy vấn. Mặc định `@OneToMany` là lazy, còn `@ManyToOne` thì lấy ngay. Hãy ghi rõ `FetchType.LAZY` cho mọi `@ManyToOne`, rồi chủ động lấy thêm ở nơi cần.

## Nhìn thấy SQL

Khi phát triển, bật log trong `application.properties`:

```text
logging.level.org.hibernate.SQL=debug
```

Mở một trang rồi đếm số câu. Thấy cùng một câu lặp lại, chỉ khác tham số, là N+1.

Mắt người sẽ bỏ sót, nên những chỗ quan trọng hãy để test đếm. Bật `spring.jpa.properties.hibernate.generate_statistics=true` trong test, rồi:

```java
Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
statistics.clear();

eventService.listWithSeatCount();

assertThat(statistics.getPrepareStatementCount()).isEqualTo(1);
```

Sau này ai đó vô tình thêm lại N+1 thì test báo đỏ.

## Ba cách sửa

Số câu truy vấn dưới đây đo với 20 sự kiện, mỗi sự kiện 5 ghế:

| Cách | Số câu | Hợp khi |
|---|---|---|
| Không làm gì | 21 | |
| `join fetch` | 1 | Cần sửa hoặc dùng cả sự kiện lẫn ghế |
| Lấy theo lô | 2 | Muốn giảm nhẹ ở mọi nơi mà ít sửa code |
| Truy vấn thẳng ra DTO | 1 | Chỉ để hiển thị |

```java
// EventRepository.java
public interface EventRepository extends JpaRepository<Event, Long> {

    @Query("select e from Event e left join fetch e.seats")
    List<Event> findAllWithSeats();

    @Query("""
            select new com.example.ticketing.EventSummary(e.id, e.name, count(s))
            from Event e left join e.seats s
            group by e.id, e.name
            order by e.id
            """)
    List<EventSummary> findSummaries();
}
```

```java
// EventSummary.java
public record EventSummary(Long id, String name, long seatCount) {}
```

**`join fetch`** lấy sự kiện và ghế trong một câu `JOIN`. Đổi lại, thông tin sự kiện lặp lại trên từng dòng ghế, nên đừng dùng khi mỗi sự kiện có hàng nghìn ghế.

**Lấy theo lô** là một dòng cấu hình. Khi chạm vào ghế của một sự kiện, Hibernate lấy luôn ghế của nhiều sự kiện khác đang có trong bộ nhớ:

```text
spring.jpa.properties.hibernate.default_batch_fetch_size=50
```

**DTO** là cách nên chọn cho màn hình danh sách. Trang này chỉ cần *số* ghế, vậy hãy để database đếm. Kéo 100 ghế về rồi đếm bằng Java là làm việc thừa, dù chỉ với một câu truy vấn.

## Hibernate tự ghi thay đổi

Đoạn này không gọi `save`, nhưng tên vẫn đổi trong database:

```java
@Transactional
public void rename(long id, String name) {
    Event event = events.findById(id).orElseThrow();
    event.rename(name);
} // transaction kết thúc, Hibernate chạy UPDATE
```

Trong một transaction, Hibernate nhớ trạng thái ban đầu của mọi entity nó đã lấy. Cuối transaction, cái nào khác thì được ghi xuống. Cơ chế này gọi là **dirty checking**.

Nó tiện khi bạn muốn sửa, và nguy hiểm khi bạn chỉ định đọc: gọi một setter để "chỉnh cho đẹp trước khi hiển thị" là sửa luôn database. Đây là thêm một lý do để màn hình đọc dùng DTO.

## Những bẫy hay gặp

**`LazyInitializationException`.** Bạn chạm vào `event.getSeats()` sau khi transaction đã đóng, nên không còn kết nối để lấy tiếp. Đừng chữa bằng cách chuyển hết sang lấy ngay. Hãy lấy đủ dữ liệu bên trong service, rồi trả ra DTO.

**`open-in-view`.** Spring Boot mặc định giữ phiên làm việc của Hibernate mở tới khi trả lời xong request. Lỗi trên biến mất, nhưng N+1 chạy lặng lẽ trong lúc tạo JSON. Nên tắt ngay từ đầu dự án:

```text
spring.jpa.open-in-view=false
```

**Trả thẳng entity ra API.** Việc tạo JSON sẽ chạm vào mọi trường, kéo theo các truy vấn lazy, có khi lặp vô hạn vì sự kiện chứa ghế, ghế lại chứa sự kiện. Luôn đổi sang DTO, xem [Thiết kế API](/system-design/thiet-ke-api#không-trả-thẳng-dòng-trong-database).

**`join fetch` cùng phân trang.** Một trang 10 sự kiện là 10 dòng sự kiện, nhưng sau `JOIN` thì thành 50 dòng, nên `LIMIT 10` đặt nhầm chỗ sẽ cắt sai. Hibernate 7 chuyển phần phân trang vào truy vấn con nên cho kết quả đúng. Các bản cũ kéo cả bảng về rồi mới cắt trong bộ nhớ, chỉ để lại một dòng cảnh báo trong log. Dự án đang dùng bản nào thì bật log SQL lên xem cho chắc.

**Để Hibernate tự sửa bảng.** `ddl-auto=update` tiện lúc thử, nhưng không dùng được cho dữ liệu thật. Bài [Migration với Flyway](/spring-boot/flyway-migration) nói về cách thay thế.

## Đánh đổi

| Được | Mất |
|---|---|
| Không phải viết các câu `INSERT`, `UPDATE`, `SELECT` theo id | SQL bị giấu, phải chủ động kiểm tra |
| Đổi dữ liệu bằng cách gọi method của object | Phải hiểu dirty checking và vòng đời của entity |
| Có sẵn kiểm tra phiên bản bằng `@Version` | Truy vấn thống kê phức tạp viết bằng JPQL khó đọc hơn SQL |

## Khi nào dùng

- Nghiệp vụ đọc vài object lên, sửa theo quy tắc, rồi lưu lại.
- Nhiều bảng có thao tác thêm, sửa, xóa giống nhau.

## Khi nào chưa cần

- Báo cáo, thống kê, truy vấn dùng tính năng riêng của PostgreSQL. Viết SQL bằng `JdbcClient` rõ ràng hơn.
- Sửa hàng loạt. `UPDATE seats SET ... WHERE event_id = 42` là một câu, còn kéo 5.000 ghế lên để sửa từng cái là hơn 5.000 câu.
- Bạn chưa quen SQL. Hãy học SQL trước, vì lúc có lỗi bạn sẽ phải đọc nó.

Hai cách dùng chung được trong một dự án, kể cả trong cùng một transaction.

## Trong thực tế

- **`@Version`** thêm một cột số phiên bản và tự kiểm tra lúc ghi. Đây là optimistic lock, xem [Transaction và lock](/system-design/transaction-va-lock).
- **`@EntityGraph`** làm việc giống `join fetch` nhưng khai báo bằng annotation, tiện khi dùng cùng method đặt tên theo quy ước như `findByStatus`.
- Lỗi N+1 không riêng của Java. **Prisma**, **Eloquent**, **Django ORM** và **SQLAlchemy** đều gặp, và đều có cách lấy kèm: `include`, `with`, `prefetch_related`, `selectinload`.

## Tự kiểm tra

<details>
<summary>1. Trang có 50 đơn, mỗi đơn hiện tên sự kiện và tên khách, cả hai đều lazy. Nhiều nhất bao nhiêu câu truy vấn?</summary>

101: một câu lấy đơn, 50 câu lấy sự kiện, 50 câu lấy khách. Con số thật có thể ít hơn, vì trong cùng một phiên Hibernate không lấy lại entity đã có. 50 đơn của cùng một sự kiện chỉ cần một câu cho sự kiện đó.
</details>

<details>
<summary>2. Có nên đổi `@OneToMany` sang lấy ngay để hết N+1?</summary>

Không. Khi đó mọi nơi lấy sự kiện đều kéo theo ghế, kể cả nơi không cần. Mà `findAll()` vẫn có thể sinh ra N+1, chỉ là chạy sớm hơn. Hãy chọn cách lấy ở từng truy vấn.
</details>

<details>
<summary>3. Một method đọc sự kiện, gọi `event.rename(event.getName().toUpperCase())` để hiển thị chữ hoa. Có gì sai?</summary>

Nếu method chạy trong transaction, tên viết hoa sẽ được ghi xuống database dù không ai gọi `save`. Việc trình bày nên làm trên DTO, không làm trên entity.
</details>
