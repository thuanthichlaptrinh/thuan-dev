---
title: "Kiểm tra đầu vào và xử lý lỗi"
seoTitle: "Kiểm tra đầu vào và xử lý lỗi trong API backend"
description: "Chặn dữ liệu sai ngay ở ranh giới, báo mọi lỗi trong một lượt, và đổi lỗi thành mã HTTP ở đúng một nơi mà không lộ chi tiết bên trong."
hint: "chặn dữ liệu sai, báo lỗi rõ"
group: "application"
order: 31
stage: 2
---

## Khái niệm

**Kiểm tra đầu vào** (validation) là kiểm tra dữ liệu người dùng gửi lên trước khi xử lý: có đủ trường không, đúng kiểu không, giá trị có hợp lý không.

**Xử lý lỗi** là quyết định trả về gì khi có chuyện không ổn: mã trạng thái nào, thông báo ra sao.

| Kiểm tra | Ví dụ |
|---|---|
| Có hay không | Thiếu email |
| Đúng kiểu | Tuổi phải là số |
| Đúng dạng | Email phải có ký tự @ |
| Trong khoảng cho phép | Mật khẩu ít nhất 8 ký tự |

Frontend cũng kiểm tra, để báo lỗi nhanh cho người dùng. Backend **vẫn phải kiểm tra lại**, vì ai cũng gửi được request thẳng tới backend mà không qua giao diện.

## Vấn đề thực tế

API đặt vé nhận JSON rồi dùng luôn. Một ngày có ba chuyện:

- App gửi `eventId` là chữ `"abc"`. Lỗi nổ ra ở tận câu SQL, người dùng nhận 500 kèm tên bảng và tên cột.
- Người dùng điền sai ba ô. Sửa ô thứ nhất, gửi lại, mới biết ô thứ hai cũng sai. Phải gửi bốn lần.
- Ai đó gửi kèm `"total": 1` và mua được vé giá 1 đồng.

Cả ba đều do thiếu một câu trả lời rõ ràng: dữ liệu được kiểm tra **ở đâu**, và lỗi được đổi thành phản hồi **ở đâu**.

## Cách giải quyết

Coi API có một đường biên. Bên ngoài là dữ liệu chưa tin được. Bên trong chỉ có dữ liệu đã đúng dạng.

```flow
c: Phía gọi (client) @ 0,0
p*: Đọc đầu vào (service) @ 1,0 | sai dạng thì dừng
s: Nghiệp vụ (service) @ 2,0 | giữ quy tắc
e: Đổi lỗi (service) @ 1.5,1 | nơi duy nhất
c -> p: JSON
p -> s: đã đúng dạng
p -> e
s -> e
caption: Mọi lỗi, dù sinh ra ở bước nào, đều đi qua một nơi trước khi thành phản hồi.
```

Kiểm tra xong thì **đổi sang một kiểu dữ liệu rõ ràng**, ví dụ `BookingRequest`, thay vì chuyển tiếp cục JSON. Code phía trong nhận kiểu này thì không phải hỏi lại "trường này có thiếu không".

## Hai loại sai khác nhau

| | Sai dạng | Vi phạm quy tắc |
|---|---|---|
| Ví dụ | `eventId` là chữ, thiếu email | Quá 4 ghế, ghế đã bán |
| Cần gì để biết | Chỉ cần nhìn vào request | Cần hiểu việc bán vé, có khi phải đọc database |
| Kiểm tra ở | Ranh giới, trước khi gọi nghiệp vụ | Service |
| Mã hay dùng | 400 | 409 nếu do trạng thái hiện tại, còn lại 400 |

Tách ra vì chúng có vòng đời khác nhau. Quy tắc "tối đa 4 ghế" phải đúng cả khi đơn được tạo từ trang quản trị hay từ một việc chạy nền, nên nó ở service như trong bài [Tổ chức code](/backend/to-chuc-code). Còn "`eventId` phải là số" chỉ là chuyện của JSON.

Một số nhóm dùng 422 cho dữ liệu đọc được nhưng không hợp lệ. Cách nào cũng được, miễn cả API dùng giống nhau. Ý nghĩa từng mã nằm ở bài [Thiết kế API](/system-design/thiet-ke-api#lỗi-phải-nói-được-chuyện-gì-đã-xảy-ra).

## Ví dụ

Chương trình gửi năm request vào hàm `handle`: một đơn hợp lệ có kèm `total` giả, một đơn sai ba trường, một đơn quá nhiều ghế, một đơn trùng ghế đã bán, và một lần database hỏng. Body được cho sẵn ở dạng đã đọc từ JSON, để ví dụ chỉ tập trung vào phần kiểm tra. Hai đoạn hiện sẵn là đọc đầu vào và đổi lỗi thành mã HTTP.

```java
// ValidationDemo.java
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

class ValidationDemo {
    static final BookingService SERVICE = new BookingService();

    public static void main(String[] args) {
        System.out.println(handle("req-1", Map.of("eventId", 1, "seats", List.of("A10", "A11"), "email", "an@ve.example", "total", 1)));
        System.out.println(handle("req-2", Map.of("eventId", "abc", "seats", List.of())));
        System.out.println(handle("req-3", Map.of("eventId", 1, "seats", List.of("B1", "B2", "B3", "B4", "B5"), "email", "an@ve.example")));
        System.out.println(handle("req-4", Map.of("eventId", 1, "seats", List.of("A11", "A12"), "email", "binh@ve.example")));
        System.out.println(handle("req-5", Map.of("eventId", 2, "seats", List.of("C1"), "email", "an@ve.example")));
    }

    static String handle(String requestId, Map<String, Object> body) {
        try {
            BookingRequest request = BookingRequest.parse(body);
            int total = SERVICE.book(request);
            return "201 đã đặt " + String.join(", ", request.seats()) + ", tổng " + total;
        } catch (Exception error) {
            return toReply(requestId, error);
        }
    }

    // [chính]
    /** Nơi duy nhất đổi lỗi thành mã HTTP. */
    static String toReply(String requestId, Exception error) {
        if (error instanceof InvalidInput invalid) return "400 " + String.join("; ", invalid.errors);
        if (error instanceof InvalidBooking) return "400 " + error.getMessage();
        if (error instanceof SeatTaken) return "409 " + error.getMessage();
        // Không lường trước: chi tiết vào log, phía gọi chỉ nhận mã tra cứu
        System.out.println("[log] " + requestId + ": " + error.getMessage());
        return "500 có lỗi ở máy chủ, mã tra cứu " + requestId;
    }
    // [/chính]
}

class InvalidInput extends RuntimeException {
    final List<String> errors;

    InvalidInput(List<String> errors) {
        super("dữ liệu sai dạng");
        this.errors = errors;
    }
}

class InvalidBooking extends RuntimeException {
    InvalidBooking(String message) { super(message); }
}

class SeatTaken extends RuntimeException {
    SeatTaken(String message) { super(message); }
}

record BookingRequest(int eventId, List<String> seats, String email) {
    /** Chỉ lấy ba trường cho phép, gom mọi lỗi rồi mới báo. */
    // [chính]
    static BookingRequest parse(Map<String, Object> body) {
        List<String> errors = new ArrayList<>();

        int eventId = 0;
        if (body.get("eventId") instanceof Integer number && number > 0) eventId = number;
        else errors.add("eventId: phải là số nguyên dương");

        List<String> seats = new ArrayList<>();
        if (body.get("seats") instanceof List<?> items) {
            for (Object item : items) if (item instanceof String seat && !seat.isEmpty()) seats.add(seat);
            if (seats.size() != items.size()) seats.clear();
        }
        if (seats.isEmpty() || new HashSet<>(seats).size() != seats.size()) errors.add("seats: phải là danh sách mã ghế, không trùng");

        String email = "";
        if (body.get("email") instanceof String text && text.contains("@")) email = text;
        else errors.add("email: phải là địa chỉ email");

        if (!errors.isEmpty()) throw new InvalidInput(errors);
        return new BookingRequest(eventId, seats, email);
    }
    // [/chính]
}

class BookingService {
    private static final int PRICE = 500_000;
    private final Set<String> sold = new HashSet<>();

    int book(BookingRequest request) {
        if (request.seats().size() > 4) throw new InvalidBooking("mỗi đơn tối đa 4 ghế");
        // Giả lập database hỏng khi đọc sự kiện 2
        if (request.eventId() == 2) throw new IllegalStateException("mất kết nối tới db-01:5432");
        for (String seat : request.seats()) if (sold.contains(seat)) throw new SeatTaken("ghế " + seat + " đã bán");
        sold.addAll(request.seats());
        return PRICE * request.seats().size();
    }
}
```

```text
201 đã đặt A10, A11, tổng 1000000
400 eventId: phải là số nguyên dương; seats: phải là danh sách mã ghế, không trùng; email: phải là địa chỉ email
400 mỗi đơn tối đa 4 ghế
409 ghế A11 đã bán
[log] req-5: mất kết nối tới db-01:5432
500 có lỗi ở máy chủ, mã tra cứu req-5
```

```typescript
// validation-demo.ts
class InvalidInput extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super('dữ liệu sai dạng');
    this.errors = errors;
  }
}
class InvalidBooking extends Error {}
class SeatTaken extends Error {}

interface BookingRequest {
  eventId: number;
  seats: string[];
  email: string;
}

const isSeatList = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((seat) => typeof seat === 'string' && seat !== '') &&
  new Set(value).size === value.length;

// [chính]
/** Chỉ lấy ba trường cho phép, gom mọi lỗi rồi mới báo. */
function parse(body: Record<string, unknown>): BookingRequest {
  const { eventId, seats, email } = body;
  const validEvent = typeof eventId === 'number' && Number.isInteger(eventId) && eventId > 0;
  const validSeats = isSeatList(seats);
  const validEmail = typeof email === 'string' && email.includes('@');

  if (validEvent && validSeats && validEmail) return { eventId, seats, email };

  const errors: string[] = [];
  if (!validEvent) errors.push('eventId: phải là số nguyên dương');
  if (!validSeats) errors.push('seats: phải là danh sách mã ghế, không trùng');
  if (!validEmail) errors.push('email: phải là địa chỉ email');
  throw new InvalidInput(errors);
}
// [/chính]

const PRICE = 500_000;

class BookingService {
  #sold = new Set<string>();

  book({ eventId, seats }: BookingRequest): number {
    if (seats.length > 4) throw new InvalidBooking('mỗi đơn tối đa 4 ghế');
    // Giả lập database hỏng khi đọc sự kiện 2
    if (eventId === 2) throw new Error('mất kết nối tới db-01:5432');
    for (const seat of seats) if (this.#sold.has(seat)) throw new SeatTaken(`ghế ${seat} đã bán`);
    for (const seat of seats) this.#sold.add(seat);
    return PRICE * seats.length;
  }
}

const service = new BookingService();

function handle(requestId: string, body: Record<string, unknown>): string {
  try {
    const request = parse(body);
    const total = service.book(request);
    return `201 đã đặt ${request.seats.join(', ')}, tổng ${total}`;
  } catch (error) {
    return toReply(requestId, error);
  }
}

// [chính]
/** Nơi duy nhất đổi lỗi thành mã HTTP. */
function toReply(requestId: string, error: unknown): string {
  if (error instanceof InvalidInput) return `400 ${error.errors.join('; ')}`;
  if (error instanceof InvalidBooking) return `400 ${error.message}`;
  if (error instanceof SeatTaken) return `409 ${error.message}`;
  // Không lường trước: chi tiết vào log, phía gọi chỉ nhận mã tra cứu
  console.log(`[log] ${requestId}: ${error instanceof Error ? error.message : String(error)}`);
  return `500 có lỗi ở máy chủ, mã tra cứu ${requestId}`;
}
// [/chính]

console.log(handle('req-1', { eventId: 1, seats: ['A10', 'A11'], email: 'an@ve.example', total: 1 }));
console.log(handle('req-2', { eventId: 'abc', seats: [] }));
console.log(handle('req-3', { eventId: 1, seats: ['B1', 'B2', 'B3', 'B4', 'B5'], email: 'an@ve.example' }));
console.log(handle('req-4', { eventId: 1, seats: ['A11', 'A12'], email: 'binh@ve.example' }));
console.log(handle('req-5', { eventId: 2, seats: ['C1'], email: 'an@ve.example' }));
```

```text
201 đã đặt A10, A11, tổng 1000000
400 eventId: phải là số nguyên dương; seats: phải là danh sách mã ghế, không trùng; email: phải là địa chỉ email
400 mỗi đơn tối đa 4 ghế
409 ghế A11 đã bán
[log] req-5: mất kết nối tới db-01:5432
500 có lỗi ở máy chủ, mã tra cứu req-5
```

```python
# validation_demo.py
from dataclasses import dataclass


class InvalidInput(Exception):
    def __init__(self, errors: list[str]) -> None:
        super().__init__("dữ liệu sai dạng")
        self.errors = errors


class InvalidBooking(Exception):
    pass


class SeatTaken(Exception):
    pass


def is_seat_list(value: object) -> bool:
    return (
        isinstance(value, list)
        and len(value) > 0
        and all(isinstance(seat, str) and seat for seat in value)
        and len(set(value)) == len(value)
    )


@dataclass(frozen=True)
class BookingRequest:
    event_id: int
    seats: list[str]
    email: str

    @classmethod
    # [chính]
    def parse(cls, body: dict) -> "BookingRequest":
        """Chỉ lấy ba trường cho phép, gom mọi lỗi rồi mới báo."""
        event_id, seats, email = body.get("eventId"), body.get("seats"), body.get("email")
        errors = []
        # Không dùng isinstance, vì True cũng được tính là int
        if type(event_id) is not int or event_id <= 0:
            errors.append("eventId: phải là số nguyên dương")
        if not is_seat_list(seats):
            errors.append("seats: phải là danh sách mã ghế, không trùng")
        if not isinstance(email, str) or "@" not in email:
            errors.append("email: phải là địa chỉ email")
        if errors:
            raise InvalidInput(errors)
        return cls(event_id, seats, email)
    # [/chính]


PRICE = 500_000


class BookingService:
    def __init__(self) -> None:
        self._sold: set[str] = set()

    def book(self, request: BookingRequest) -> int:
        if len(request.seats) > 4:
            raise InvalidBooking("mỗi đơn tối đa 4 ghế")
        # Giả lập database hỏng khi đọc sự kiện 2
        if request.event_id == 2:
            raise ConnectionError("mất kết nối tới db-01:5432")
        for seat in request.seats:
            if seat in self._sold:
                raise SeatTaken(f"ghế {seat} đã bán")
        self._sold.update(request.seats)
        return PRICE * len(request.seats)


service = BookingService()


def handle(request_id: str, body: dict) -> str:
    try:
        request = BookingRequest.parse(body)
        total = service.book(request)
        return f"201 đã đặt {', '.join(request.seats)}, tổng {total}"
    except Exception as error:
        return to_reply(request_id, error)


# [chính]
def to_reply(request_id: str, error: Exception) -> str:
    """Nơi duy nhất đổi lỗi thành mã HTTP."""
    if isinstance(error, InvalidInput):
        return f"400 {'; '.join(error.errors)}"
    if isinstance(error, InvalidBooking):
        return f"400 {error}"
    if isinstance(error, SeatTaken):
        return f"409 {error}"
    # Không lường trước: chi tiết vào log, phía gọi chỉ nhận mã tra cứu
    print(f"[log] {request_id}: {error}")
    return f"500 có lỗi ở máy chủ, mã tra cứu {request_id}"
# [/chính]


print(handle("req-1", {"eventId": 1, "seats": ["A10", "A11"], "email": "an@ve.example", "total": 1}))
print(handle("req-2", {"eventId": "abc", "seats": []}))
print(handle("req-3", {"eventId": 1, "seats": ["B1", "B2", "B3", "B4", "B5"], "email": "an@ve.example"}))
print(handle("req-4", {"eventId": 1, "seats": ["A11", "A12"], "email": "binh@ve.example"}))
print(handle("req-5", {"eventId": 2, "seats": ["C1"], "email": "an@ve.example"}))
```

```text
201 đã đặt A10, A11, tổng 1000000
400 eventId: phải là số nguyên dương; seats: phải là danh sách mã ghế, không trùng; email: phải là địa chỉ email
400 mỗi đơn tối đa 4 ghế
409 ghế A11 đã bán
[log] req-5: mất kết nối tới db-01:5432
500 có lỗi ở máy chủ, mã tra cứu req-5
```

```php
<?php
// validation-demo.php
declare(strict_types=1);

class InvalidInput extends RuntimeException
{
    public function __construct(public readonly array $errors)
    {
        parent::__construct('dữ liệu sai dạng');
    }
}
class InvalidBooking extends RuntimeException {}
class SeatTaken extends RuntimeException {}

function isSeatList(mixed $value): bool
{
    if (!is_array($value) || !array_is_list($value) || $value === []) return false;
    foreach ($value as $seat) {
        if (!is_string($seat) || $seat === '') return false;
    }
    return count(array_unique($value)) === count($value);
}

class BookingRequest
{
    private function __construct(
        public readonly int $eventId,
        public readonly array $seats,
        public readonly string $email,
    ) {}

    // [chính]
    /** Chỉ lấy ba trường cho phép, gom mọi lỗi rồi mới báo. */
    public static function parse(array $body): self
    {
        $eventId = $body['eventId'] ?? null;
        $seats = $body['seats'] ?? null;
        $email = $body['email'] ?? null;

        $errors = [];
        if (!is_int($eventId) || $eventId <= 0) $errors[] = 'eventId: phải là số nguyên dương';
        if (!isSeatList($seats)) $errors[] = 'seats: phải là danh sách mã ghế, không trùng';
        if (!is_string($email) || !str_contains($email, '@')) $errors[] = 'email: phải là địa chỉ email';
        if ($errors !== []) throw new InvalidInput($errors);
        return new self($eventId, $seats, $email);
    }
    // [/chính]
}

class BookingService
{
    private const PRICE = 500_000;
    private array $sold = [];

    public function book(BookingRequest $request): int
    {
        if (count($request->seats) > 4) throw new InvalidBooking('mỗi đơn tối đa 4 ghế');
        // Giả lập database hỏng khi đọc sự kiện 2
        if ($request->eventId === 2) throw new RuntimeException('mất kết nối tới db-01:5432');
        foreach ($request->seats as $seat) {
            if (in_array($seat, $this->sold, true)) throw new SeatTaken("ghế $seat đã bán");
        }
        $this->sold = [...$this->sold, ...$request->seats];
        return self::PRICE * count($request->seats);
    }
}

function handle(BookingService $service, string $requestId, array $body): string
{
    try {
        $request = BookingRequest::parse($body);
        $total = $service->book($request);
        return '201 đã đặt ' . implode(', ', $request->seats) . ", tổng $total";
    } catch (Throwable $error) {
        return toReply($requestId, $error);
    }
}

// [chính]
/** Nơi duy nhất đổi lỗi thành mã HTTP. */
function toReply(string $requestId, Throwable $error): string
{
    if ($error instanceof InvalidInput) return '400 ' . implode('; ', $error->errors);
    if ($error instanceof InvalidBooking) return '400 ' . $error->getMessage();
    if ($error instanceof SeatTaken) return '409 ' . $error->getMessage();
    // Không lường trước: chi tiết vào log, phía gọi chỉ nhận mã tra cứu
    echo "[log] $requestId: {$error->getMessage()}\n";
    return "500 có lỗi ở máy chủ, mã tra cứu $requestId";
}
// [/chính]

$service = new BookingService();
echo handle($service, 'req-1', ['eventId' => 1, 'seats' => ['A10', 'A11'], 'email' => 'an@ve.example', 'total' => 1]), "\n";
echo handle($service, 'req-2', ['eventId' => 'abc', 'seats' => []]), "\n";
echo handle($service, 'req-3', ['eventId' => 1, 'seats' => ['B1', 'B2', 'B3', 'B4', 'B5'], 'email' => 'an@ve.example']), "\n";
echo handle($service, 'req-4', ['eventId' => 1, 'seats' => ['A11', 'A12'], 'email' => 'binh@ve.example']), "\n";
echo handle($service, 'req-5', ['eventId' => 2, 'seats' => ['C1'], 'email' => 'an@ve.example']), "\n";
```

```text
201 đã đặt A10, A11, tổng 1000000
400 eventId: phải là số nguyên dương; seats: phải là danh sách mã ghế, không trùng; email: phải là địa chỉ email
400 mỗi đơn tối đa 4 ghế
409 ghế A11 đã bán
[log] req-5: mất kết nối tới db-01:5432
500 có lỗi ở máy chủ, mã tra cứu req-5
```

Dòng `[log]` in ra màn hình cho dễ thấy. Trong ứng dụng thật nó nằm ở log của máy chủ, kèm cả stack trace, và phía gọi không nhìn thấy.

## Chỉ nhận trường cho phép

Request đầu tiên gửi `total` là 1, nhưng tổng tiền vẫn là 1.000.000. Không có dòng nào chặn `total`. Nó bị bỏ qua vì `parse` chỉ lấy đúng ba trường.

Đây là cách làm theo **danh sách cho phép**. Cách ngược lại là nhận tất cả rồi loại những trường nguy hiểm, và nó hỏng vào ngày bạn thêm một cột mới mà quên loại.

Trường lạ thì bỏ qua hay báo lỗi?

- **Bỏ qua** thì phía gọi cũ và mới đều chạy được.
- **Báo lỗi** thì phía gọi phát hiện ngay khi gõ nhầm tên một trường không bắt buộc.

Chọn một cách cho cả API và ghi vào tài liệu.

## Báo mọi lỗi trong một lượt

`parse` gom lỗi vào danh sách, cuối cùng mới ném. Mỗi lỗi ghi rõ **tên trường**, nên giao diện hiện được thông báo ngay dưới ô nhập. Trong JSON thật, nên trả một mảng có cấu trúc thay vì một chuỗi:

```json
{
  "title": "Dữ liệu chưa hợp lệ",
  "status": 400,
  "errors": [
    { "field": "eventId", "message": "phải là số nguyên dương" },
    { "field": "email", "message": "phải là địa chỉ email" }
  ]
}
```

Việc gom chỉ áp dụng cho lỗi dạng dữ liệu. Khi dạng đã sai thì dừng, không chạy tiếp quy tắc nghiệp vụ: không thể hỏi ghế còn trống không khi chưa biết sự kiện nào.

Đừng quên giới hạn kích thước: độ dài chuỗi, số phần tử, và dung lượng cả body. Body quá lớn phải bị từ chối trước khi đọc hết vào bộ nhớ.

## Một nơi đổi lỗi thành mã HTTP

Service ném lỗi có tên nghiệp vụ, `toReply` quyết định mã. Có một nơi như vậy thì mọi API trả lỗi cùng một dạng, và thêm loại lỗi mới chỉ thêm một dòng.

Phần cuối của hàm dành cho **mọi lỗi chưa biết tên**, và có ba việc phải làm:

1. Trả 500, vì đây là lỗi của máy chủ chứ không phải của phía gọi.
2. Ghi đầy đủ chi tiết vào log, kèm mã request.
3. Trả ra ngoài đúng mã đó, không kèm nội dung lỗi. Tên máy `db-01`, câu SQL hay đường dẫn file là thông tin có ích cho kẻ tấn công.

Người dùng báo "mã tra cứu req-5", bạn tìm trong log là ra. Trong thực tế, mã này là một chuỗi ngẫu nhiên tạo lúc nhận request.

## Những lỗi hay gặp

- **Bắt lỗi quá sớm.** Mỗi hàm một khối bắt lỗi rồi trả giá trị rỗng. Lỗi thật biến mất. Không xử lý được thì để nó đi lên.
- **Đổi mọi lỗi thành 400.** Database hỏng mà trả 400 thì phía gọi đi tìm lỗi ở dữ liệu của họ, còn hệ thống giám sát thì im lặng.
- **Tin rằng kiểm tra đầu vào thay được ràng buộc database.** Hai request cùng lúc đều qua bước kiểm tra. Vẫn cần `UNIQUE`, xem [Transaction và lock](/system-design/transaction-va-lock).
- **Kiểm tra đầu vào để chống SQL injection.** Việc đó là của truy vấn có tham số, xem [Bảo mật cơ bản](/system-design/bao-mat#dữ-liệu-gửi-lên).

## Đánh đổi

| Được | Mất |
|---|---|
| Code bên trong không phải kiểm tra lại dạng dữ liệu | Thêm một kiểu dữ liệu cho mỗi API |
| Lỗi có cùng một dạng, dễ tìm trong log | Phải đặt tên và phân loại lỗi từ đầu |

## Khi nào dùng

- Mọi nơi dữ liệu đi vào từ bên ngoài: request, tin nhắn trong hàng đợi, file tải lên, phản hồi của dịch vụ khác.

## Khi nào chưa cần

- Giữa hai hàm trong cùng ứng dụng. Dữ liệu đã qua ranh giới thì không cần kiểm tra dạng thêm lần nữa ở từng lớp.
- Biểu thức kiểm tra email thật phức tạp. Có `@` là đủ để bắt lỗi gõ nhầm, còn muốn biết email có thật thì gửi thư xác nhận.

## Tự kiểm tra

<details>
<summary>1. "Sự kiện chưa mở bán" là sai dạng hay vi phạm quy tắc? Trả mã nào?</summary>

Vi phạm quy tắc. Request hoàn toàn đúng dạng, và phải đọc dữ liệu sự kiện mới biết. Nó được kiểm tra ở service, và 409 là hợp lý vì gửi lại sau giờ mở bán thì được.
</details>

<details>
<summary>2. Vì sao không trả nội dung lỗi của database cho phía gọi, dù nó giúp tìm lỗi nhanh hơn?</summary>

Nó lộ tên máy, tên bảng, có khi cả dữ liệu của người khác, mà người dùng cũng không sửa được gì. Mã tra cứu cho bạn tìm ra đúng chi tiết đó trong log mà không lộ ra ngoài.
</details>

<details>
<summary>3. Trang web đã kiểm tra đủ ba ô. Bỏ bước kiểm tra ở API được không?</summary>

Không. Ai cũng gửi được request thẳng tới API bằng `curl`. Kiểm tra ở trang web giúp người dùng thấy lỗi sớm, kiểm tra ở API mới giữ cho dữ liệu đúng.
</details>
