---
title: "Tổ chức code"
seoTitle: "Tổ chức code backend: tách HTTP, nghiệp vụ, dữ liệu và dependency injection"
description: "Tách phần HTTP, nghiệp vụ và dữ liệu để đổi một phần không phải sửa phần kia, và test được quy tắc mà không cần server hay database."
hint: "tách HTTP, nghiệp vụ và dữ liệu"
group: "application"
order: 60
stage: 5
---

## Khái niệm

**Tổ chức code** là chia chương trình thành các phần, mỗi phần lo một loại việc. Backend thường chia làm ba lớp:

| Lớp | Còn gọi là | Lo việc gì |
|---|---|---|
| **Handler** | Controller | Nhận request, trả response |
| **Service** | Service layer | Các quy tắc của ứng dụng |
| **Repository** | Data access | Đọc và ghi database |

Lớp trên gọi lớp dưới: handler gọi service, service gọi repository.

Lợi ích:

- Sửa một phần mà ít ảnh hưởng phần khác.
- Biết ngay cần tìm code ở đâu.
- Kiểm tra được từng phần riêng.

**Dependency injection** là cách một class nhận những thứ nó cần từ bên ngoài, thay vì tự tạo ra.

## Vấn đề thực tế

API đặt vé đầu tiên thường là một hàm làm tất cả: đọc JSON, kiểm tra số ghế, chạy SQL, tính tiền, gửi email, trả mã 201. Ngắn và chạy được. Sau vài tháng:

- Muốn test quy tắc "tối đa 4 ghế" phải bật cả server lẫn database.
- Trang quản trị cũng cần đặt vé, nên quy tắc bị chép sang chỗ thứ hai, rồi hai nơi lệch nhau.
- Chạy test là gửi email thật.

## Cách giải quyết

Có ba loại việc, thay đổi vì ba lý do khác nhau. Để mỗi loại ở một nơi:

| Phần | Lo việc gì | Không được biết |
|---|---|---|
| **Handler** (controller) | Đọc request, gọi nghiệp vụ, đổi kết quả thành mã HTTP | SQL |
| **Service** | Quy tắc: tối đa 4 ghế, ghế phải còn trống | HTTP và SQL |
| **Repository** | Đọc và ghi dữ liệu | Quy tắc và HTTP |

```flow
h: Handler (service) @ 0,0 | HTTP
s*: Service (service) @ 1,0 | quy tắc
r: Repository (service) @ 2,0 | dữ liệu
db: Database (database) @ 3,0
h -> s: đặt ghế
s -> r: đánh dấu
r -> db: SQL
caption: Lời gọi đi một chiều từ trái sang phải. Phần giữa là phần đáng giá nhất và không phụ thuộc công nghệ nào.
```

Câu hỏi để biết code nên nằm ở đâu: *nếu ngày mai đổi HTTP thành dòng lệnh, đoạn này có phải sửa không?* Có thì thuộc handler. *Đổi database thì sao?* Có thì thuộc repository. Không cả hai thì thuộc service.

## Nhận thứ mình cần từ bên ngoài

Service cần repository, nhưng **không tự tạo** ra nó. Nó nhận qua constructor. Cách này gọi là **dependency injection**, và chỉ là truyền tham số, không cần framework nào.

Nhờ vậy, chạy thật thì truyền repository dùng PostgreSQL, còn khi test thì truyền một bản giữ dữ liệu trong bộ nhớ.

## Ví dụ

```java
// LayersDemo.java
import java.util.HashSet;
import java.util.List;
import java.util.Set;

class LayersDemo {
    public static void main(String[] args) {
        // [chính]
        // Nơi duy nhất biết các phần được nối với nhau thế nào
        BookingService service = new BookingService(new InMemorySeats());
        BookingHandler handler = new BookingHandler(service);
        // [/chính]

        System.out.println(handler.post(List.of("A10", "A11")));
        System.out.println(handler.post(List.of("A11", "A12")));
        System.out.println(handler.post(List.of()));
    }
}

class InvalidBooking extends RuntimeException {
    InvalidBooking(String message) { super(message); }
}

class SeatTaken extends RuntimeException {
    SeatTaken(String message) { super(message); }
}

interface SeatRepository {
    /** Giữ tất cả các ghế, hoặc không ghế nào. */
    boolean reserveAll(List<String> seats);
}

class InMemorySeats implements SeatRepository {
    private final Set<String> sold = new HashSet<>();

    public boolean reserveAll(List<String> seats) {
        if (seats.stream().anyMatch(sold::contains)) return false;
        return sold.addAll(seats);
    }
}

// [chính]
class BookingService {
    private final SeatRepository seats;

    BookingService(SeatRepository seats) {
        this.seats = seats;
    }

    void book(List<String> wanted) {
        if (wanted.isEmpty() || wanted.size() > 4) throw new InvalidBooking("chọn từ 1 đến 4 ghế");
        if (!seats.reserveAll(wanted)) throw new SeatTaken("có ghế đã bán");
    }
}
// [/chính]

class BookingHandler {
    private final BookingService service;

    BookingHandler(BookingService service) {
        this.service = service;
    }

    // [chính]
    String post(List<String> seats) {
        try {
            service.book(seats);
            return "201 đã đặt " + String.join(", ", seats);
        } catch (InvalidBooking error) {
            return "400 " + error.getMessage();
        } catch (SeatTaken error) {
            return "409 " + error.getMessage();
        }
    }
    // [/chính]
}
```

```text
201 đã đặt A10, A11
409 có ghế đã bán
400 chọn từ 1 đến 4 ghế
```

```typescript
// layers-demo.ts
class InvalidBooking extends Error {}
class SeatTaken extends Error {}

interface SeatRepository {
  /** Giữ tất cả các ghế, hoặc không ghế nào. */
  reserveAll(seats: string[]): boolean;
}

class InMemorySeats implements SeatRepository {
  #sold = new Set<string>();

  reserveAll(seats: string[]): boolean {
    if (seats.some((seat) => this.#sold.has(seat))) return false;
    for (const seat of seats) this.#sold.add(seat);
    return true;
  }
}

// [chính]
class BookingService {
  #seats: SeatRepository;

  constructor(seats: SeatRepository) {
    this.#seats = seats;
  }

  book(wanted: string[]): void {
    if (wanted.length < 1 || wanted.length > 4) throw new InvalidBooking('chọn từ 1 đến 4 ghế');
    if (!this.#seats.reserveAll(wanted)) throw new SeatTaken('có ghế đã bán');
  }
}
// [/chính]

class BookingHandler {
  #service: BookingService;

  constructor(service: BookingService) {
    this.#service = service;
  }

  // [chính]
  post(seats: string[]): string {
    try {
      this.#service.book(seats);
      return `201 đã đặt ${seats.join(', ')}`;
    } catch (error) {
      if (error instanceof InvalidBooking) return `400 ${error.message}`;
      if (error instanceof SeatTaken) return `409 ${error.message}`;
      throw error;
    }
  }
  // [/chính]
}

// [chính]
// Nơi duy nhất biết các phần được nối với nhau thế nào
const service = new BookingService(new InMemorySeats());
const handler = new BookingHandler(service);
// [/chính]

console.log(handler.post(['A10', 'A11']));
console.log(handler.post(['A11', 'A12']));
console.log(handler.post([]));
```

```text
201 đã đặt A10, A11
409 có ghế đã bán
400 chọn từ 1 đến 4 ghế
```

```python
# layers_demo.py
from typing import Protocol


class InvalidBooking(Exception):
    pass


class SeatTaken(Exception):
    pass


class SeatRepository(Protocol):
    def reserve_all(self, seats: list[str]) -> bool:
        """Giữ tất cả các ghế, hoặc không ghế nào."""
        ...


class InMemorySeats:
    def __init__(self) -> None:
        self._sold: set[str] = set()

    def reserve_all(self, seats: list[str]) -> bool:
        if self._sold.intersection(seats):
            return False
        self._sold.update(seats)
        return True


# [chính]
class BookingService:
    def __init__(self, seats: SeatRepository) -> None:
        self._seats = seats

    def book(self, wanted: list[str]) -> None:
        if not 1 <= len(wanted) <= 4:
            raise InvalidBooking("chọn từ 1 đến 4 ghế")
        if not self._seats.reserve_all(wanted):
            raise SeatTaken("có ghế đã bán")
# [/chính]


class BookingHandler:
    def __init__(self, service: BookingService) -> None:
        self._service = service

    # [chính]
    def post(self, seats: list[str]) -> str:
        try:
            self._service.book(seats)
            return f"201 đã đặt {', '.join(seats)}"
        except InvalidBooking as error:
            return f"400 {error}"
        except SeatTaken as error:
            return f"409 {error}"
    # [/chính]


# [chính]
# Nơi duy nhất biết các phần được nối với nhau thế nào
service = BookingService(InMemorySeats())
handler = BookingHandler(service)
# [/chính]

print(handler.post(["A10", "A11"]))
print(handler.post(["A11", "A12"]))
print(handler.post([]))
```

```text
201 đã đặt A10, A11
409 có ghế đã bán
400 chọn từ 1 đến 4 ghế
```

```php
<?php
// layers-demo.php
declare(strict_types=1);

class InvalidBooking extends RuntimeException {}
class SeatTaken extends RuntimeException {}

interface SeatRepository
{
    /** Giữ tất cả các ghế, hoặc không ghế nào. */
    public function reserveAll(array $seats): bool;
}

class InMemorySeats implements SeatRepository
{
    private array $sold = [];

    public function reserveAll(array $seats): bool
    {
        if (array_intersect($seats, $this->sold) !== []) return false;
        $this->sold = [...$this->sold, ...$seats];
        return true;
    }
}

// [chính]
class BookingService
{
    public function __construct(private SeatRepository $seats) {}

    public function book(array $wanted): void
    {
        if (count($wanted) < 1 || count($wanted) > 4) throw new InvalidBooking('chọn từ 1 đến 4 ghế');
        if (!$this->seats->reserveAll($wanted)) throw new SeatTaken('có ghế đã bán');
    }
}
// [/chính]

class BookingHandler
{
    public function __construct(private BookingService $service) {}

    // [chính]
    public function post(array $seats): string
    {
        try {
            $this->service->book($seats);
            return '201 đã đặt ' . implode(', ', $seats);
        } catch (InvalidBooking $error) {
            return '400 ' . $error->getMessage();
        } catch (SeatTaken $error) {
            return '409 ' . $error->getMessage();
        }
    }
    // [/chính]
}

// [chính]
// Nơi duy nhất biết các phần được nối với nhau thế nào
$service = new BookingService(new InMemorySeats());
$handler = new BookingHandler($service);
// [/chính]

echo $handler->post(['A10', 'A11']), "\n";
echo $handler->post(['A11', 'A12']), "\n";
echo $handler->post([]), "\n";
```

```text
201 đã đặt A10, A11
409 có ghế đã bán
400 chọn từ 1 đến 4 ghế
```

Ba điểm đáng nhìn kỹ:

- **Service báo lỗi bằng tên nghiệp vụ**, như `SeatTaken`. Chỉ handler biết lỗi đó ứng với mã 409. Gọi service từ dòng lệnh thì không dính gì tới HTTP.
- **Repository nhận cả danh sách ghế** thay vì để service hỏi rồi mới ghi. Bản dùng database thật nhờ vậy gộp được kiểm tra và ghi vào một transaction, xem [Transaction và lock](/system-design/transaction-va-lock).
- **Chỉ có một chỗ nối các phần lại.** Framework có dependency injection tự làm đúng đoạn này.

Ví dụ còn bỏ sót một quy tắc: đặt `B1` hai lần trong cùng một đơn vẫn được chấp nhận. Hãy thử sửa, rồi xem bài [Kiểm tra đầu vào và xử lý lỗi](/backend/kiem-tra-dau-vao).

## Chia thư mục thế nào

Cách hay gặp là chia theo loại: `handlers/`, `services/`, `repositories/`. Khi có 30 tính năng, mỗi lần sửa một thứ phải mở ba thư mục. Chia theo **tính năng** thường dễ sống hơn:

```text
bookings/   handler, service, repository của đặt vé
events/     handler, service, repository của sự kiện
users/
```

Mở một thư mục là thấy trọn một tính năng. Sau này muốn tách thành dịch vụ riêng cũng dễ hơn.

## Đánh đổi

| Được | Mất |
|---|---|
| Test quy tắc trong vài mili giây | Thêm file và thêm bước khi lần theo code |
| Đổi database hay framework ít ảnh hưởng quy tắc | Với tính năng chỉ đọc rồi trả, các lớp chỉ chuyển tiếp |

## Khi nào dùng

- Có quy tắc nghiệp vụ thật, hoặc cùng một việc được gọi từ nhiều nơi.

## Khi nào chưa cần

- Script dùng một lần, hoặc API chỉ đọc một bảng rồi trả ra. Handler gọi thẳng repository là đủ.
- Interface cho mọi class. Chỉ tạo khi có bản thứ hai thật sự, kể cả bản giả dùng trong test.

## Tự kiểm tra

<details>
<summary>1. Service trả về luôn mã 409. Có gì không ổn?</summary>

Service bị gắn vào HTTP. Gọi nó từ một việc chạy nền hay từ dòng lệnh thì 409 không có nghĩa gì. Hãy để service báo lỗi nghiệp vụ, còn handler đổi sang mã.
</details>

<details>
<summary>2. Quy tắc "tối đa 4 ghế" nên đặt ở handler hay service?</summary>

Service, vì đó là quy tắc của việc bán vé. Handler có thể kiểm tra dạng dữ liệu, ví dụ `seats` phải là một danh sách. Đặt quy tắc ở handler thì nơi khác gọi service sẽ bỏ qua nó.
</details>

<details>
<summary>3. Không dùng framework thì có dependency injection được không?</summary>

Được, ví dụ trên chính là như vậy. Dependency injection là nhận thứ mình cần qua tham số. Framework chỉ tự động hóa phần tạo và nối.
</details>
