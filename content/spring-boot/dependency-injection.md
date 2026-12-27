---
title: "Dependency injection"
seoTitle: "Dependency injection trong Spring Boot: bean, constructor, lỗi hay gặp"
description: "Vì sao một class nên nhận thứ nó cần từ bên ngoài, Spring nối các class lại với nhau thế nào, và cách đọc ba lỗi khởi động hay gặp."
hint: "nhận thứ mình cần từ bên ngoài"
group: "spring"
order: 0
stage: 0
---

## Vấn đề

Đặt vé xong thì gửi email. Cách viết đầu tiên thường là tạo luôn thứ mình cần:

```java
class BookingService {
    private final EmailSender emails = new SmtpEmailSender("smtp.ve.example", 587);

    void book(String email, String seat) {
        // ... lưu đơn
        emails.send(email, "Vé " + seat);
    }
}
```

Code chạy được, rồi lần lượt gặp ba chuyện:

- Chạy test là gửi email thật tới khách.
- Đổi nhà cung cấp email thì phải sửa `BookingService`, dù cách đặt vé không đổi.
- Địa chỉ máy chủ nằm trong code, nên máy bạn và máy chủ thật dùng chung một cấu hình.

## Ý tưởng

`BookingService` chỉ nên nói **"tôi cần một thứ gửi được email"**. Tạo thứ đó và đưa vào là việc của nơi khác. Đó là toàn bộ ý của dependency injection, viết tắt là DI. Nó không cần framework nào:

```java
// DependencyInjectionDemo.java
import java.util.ArrayList;
import java.util.List;

class DependencyInjectionDemo {
    public static void main(String[] args) {
        new BookingService(new SmtpEmailSender()).book("an@example.com", "A10");

        FakeEmailSender fake = new FakeEmailSender();
        new BookingService(fake).book("binh@example.com", "A11");
        System.out.println("Trong test: " + fake.sent);
    }
}

interface EmailSender {
    void send(String to, String content);
}

class SmtpEmailSender implements EmailSender {
    public void send(String to, String content) {
        System.out.println("SMTP -> " + to + ": " + content);
    }
}

class FakeEmailSender implements EmailSender {
    final List<String> sent = new ArrayList<>();

    public void send(String to, String content) {
        sent.add(to + ": " + content);
    }
}

class BookingService {
    private final EmailSender emails;

    BookingService(EmailSender emails) {
        this.emails = emails;
    }

    void book(String email, String seat) {
        emails.send(email, "Vé " + seat);
    }
}
```

```text
SMTP -> an@example.com: Vé A10
Trong test: [binh@example.com: Vé A11]
```

`BookingService` không đổi dòng nào giữa hai lần chạy. Đây cũng là chữ D trong SOLID, xem [Dependency Inversion](/design-pattern/nen-tang#d-dependency-inversion).

## Spring nối giúp bạn

Với 5 class, bạn tự `new` trong `main` là đủ. Với 200 class, đoạn nối đó dài và phải viết đúng thứ tự. Spring làm phần này: lúc khởi động, nó tạo các object, xem constructor của mỗi cái cần gì, rồi đưa vào. Object do Spring tạo và giữ gọi là **bean**, nơi giữ chúng gọi là **container**.

```java
@Component
class SmtpEmailSender implements EmailSender { /* ... */ }

@Service
class BookingService {
    private final EmailSender emails;

    BookingService(EmailSender emails) {
        this.emails = emails;
    }
}
```

Class chỉ có một constructor thì không cần thêm `@Autowired`. `@Service` và `@Repository` cũng là một dạng `@Component`, tên khác để người đọc biết vai trò. `@Repository` còn đổi lỗi của database sang các exception chung của Spring.

```sequence
main: main()
spring: Container
mail: SmtpEmailSender
booking: BookingService
main -> spring: khởi động
spring -> mail: tạo
spring -> booking: tạo, truyền SmtpEmailSender
spring --> main: sẵn sàng nhận request
caption: Container tạo thứ không phụ thuộc ai trước, rồi mới tới thứ cần nó.
```

### Khi không sửa được class

Class của thư viện thì không gắn `@Component` vào được. Khi đó viết một method tạo ra nó:

```java
@Configuration
class TimeConfig {
    @Bean
    Clock clock() {
        return Clock.systemDefaultZone();
    }
}
```

Nhận `Clock` qua constructor thay vì gọi thẳng `Instant.now()` có lợi ngay: test đặt được "bây giờ là 19:59, một phút trước giờ diễn".

## Vì sao là constructor

Bạn sẽ gặp code cũ gắn `@Autowired` thẳng lên trường. Nên tránh, vì constructor cho nhiều hơn:

| | Qua constructor | Qua trường |
|---|---|---|
| Trường là `final` | Được | Không |
| Tạo object trong test | `new BookingService(fake)` | Phải bật Spring hoặc dùng reflection |
| Thiếu phụ thuộc | Không biên dịch được | `NullPointerException` lúc chạy |
| Class cần quá nhiều thứ | Thấy ngay vì constructor dài | Dễ bị che đi |

Dòng cuối rất có ích. Constructor có 9 tham số là lời nhắc rằng class đang làm quá nhiều việc.

## Đọc ba lỗi khởi động hay gặp

Spring báo lỗi ngay lúc khởi động, trước khi nhận request nào. Tìm dòng `APPLICATION FAILED TO START` rồi đọc phần ngay dưới.

**Không có bean nào phù hợp**

> required a bean of type 'EmailSender' that could not be found

Thường do quên `@Component`, hoặc class nằm ngoài package của class có `@SpringBootApplication`. Spring chỉ quét package đó và các package con.

**Có nhiều hơn một**

> required a single bean, but 2 were found

Có cả `SmtpEmailSender` và `FakeEmailSender` mà Spring không biết chọn cái nào. Đặt `@Primary` lên bản mặc định, hoặc chỉ rõ bằng `@Qualifier("fakeEmailSender")` ở nơi nhận.

Spring còn thử một cách nữa trước khi báo lỗi: so **tên tham số** với tên bean. Tham số tên `fakeEmailSender` sẽ nhận đúng bean đó. Đừng dựa vào điều này, vì một lần đổi tên biến cho đẹp có thể đổi luôn object được truyền vào.

**Vòng tròn**

> The dependencies of some of the beans in the application context form a cycle

A cần B, B lại cần A, nên không cái nào tạo trước được. Có thể ép Spring bỏ qua, nhưng vòng tròn thường nghĩa là hai class đang giữ chung một trách nhiệm. Tách phần chung ra class thứ ba, hoặc để một bên phát sự kiện thay vì gọi ngược lại.

## Một bean, nhiều request

Mặc định mỗi bean chỉ có **một object dùng chung cho cả ứng dụng**, trong khi nhiều request chạy cùng lúc. Vì vậy đoạn này sai:

```java
@Service
class BookingService {
    private String currentUser; // mọi request dùng chung trường này

    void book(String user, long seatId) {
        this.currentUser = user;
        // request khác có thể vừa ghi đè currentUser
        save(currentUser, seatId);
    }
}
```

Chạy một mình thì luôn đúng. Lúc đông người, vé của An mang tên Bình. Dữ liệu của một request phải nằm trong tham số và biến cục bộ. Trường của bean chỉ giữ các phụ thuộc và cấu hình không đổi. Xem thêm [Concurrency và I/O](/system-design/concurrency-va-io).

## Đánh đổi

| Được | Mất |
|---|---|
| Thay được từng phần khi test | Phải học cách Spring chọn và tạo bean |
| Nhìn constructor biết class cần gì | Đọc code không thấy ngay class nào thật sự được dùng |
| Lỗi nối sai lộ ra lúc khởi động | Lỗi nối sai không bị phát hiện lúc biên dịch |

## Khi nào dùng

- Thứ chạm ra ngoài: database, email, cổng thanh toán, đồng hồ, bộ sinh số ngẫu nhiên.
- Thứ có nhiều bản tùy môi trường.

## Khi nào chưa cần

- Object chỉ chứa dữ liệu, như `Money` hay một DTO. Cứ `new` bình thường.
- Hàm tính toán thuần, cùng đầu vào luôn cho cùng đầu ra. Gọi thẳng là đủ.
- Interface chỉ có một class hiện thực và không cần thay khi test. Nhận thẳng class đó qua constructor vẫn là dependency injection.

## Trong thực tế

- **Spring Boot** tạo sẵn nhiều bean dựa trên thư viện có trong dự án. Thêm driver PostgreSQL và địa chỉ kết nối là có `DataSource`, không phải viết gì.
- **`@Transactional`** hoạt động được vì container không đưa cho bạn object gốc mà đưa một lớp bọc quanh nó. Do đó gọi `this.book()` từ trong cùng class sẽ bỏ qua transaction. Bài [Proxy](/design-pattern/proxy) giải thích cách này.
- **NestJS**, **Laravel** và **Symfony** cũng có container theo cùng ý tưởng.

## Tự kiểm tra

<details>
<summary>1. Dependency injection và Spring có phải là một không?</summary>

Không. Dependency injection là việc nhận phụ thuộc từ bên ngoài, viết bằng Java thuần cũng được. Spring chỉ tự động hóa việc tạo và nối các object.
</details>

<details>
<summary>2. `BookingService` lưu người dùng hiện tại vào một trường. Vì sao test qua hết mà lên thật lại sai?</summary>

Test thường chạy từng request một. Lên thật, nhiều request dùng chung một object `BookingService`, nên request này ghi đè trường của request kia.
</details>

<details>
<summary>3. Constructor của một service có 10 tham số. Đổi sang `@Autowired` trên trường có giải quyết được không?</summary>

Không, chỉ giấu triệu chứng đi. Class vẫn phụ thuộc 10 thứ. Hãy tìm nhóm tham số luôn đi cùng nhau và tách thành một class riêng.
</details>
