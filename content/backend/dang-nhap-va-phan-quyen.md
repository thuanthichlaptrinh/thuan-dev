---
title: "Đăng nhập và phân quyền"
seoTitle: "Cách làm đăng nhập và phân quyền: băm mật khẩu, session, 403 hay 404"
description: "Làm từng bước đăng ký, đăng nhập, đăng xuất và kiểm tra quyền sở hữu, kèm ví dụ chạy được bằng bốn ngôn ngữ."
hint: "băm mật khẩu, session, quyền sở hữu"
group: "application"
order: 32
stage: 2
---

## Khái niệm

| Khái niệm | Tiếng Anh | Trả lời câu hỏi |
|---|---|---|
| **Xác thực** | Authentication | Bạn là ai? |
| **Phân quyền** | Authorization | Bạn được làm gì? |

HTTP không tự nhớ ai đã đăng nhập. Vì vậy sau khi đăng nhập, client phải gửi kèm một thứ để server nhận ra mình. Có hai cách chính:

- **Session:** server lưu thông tin đăng nhập, client giữ một mã ngẫu nhiên, thường nằm trong cookie.
- **Token**, hay gặp nhất là JWT: thông tin nằm ngay trong token và có chữ ký để không ai sửa được.

**Băm mật khẩu** (hash) là biến mật khẩu thành một chuỗi không đổi ngược lại được. Database chỉ lưu chuỗi đó, không bao giờ lưu mật khẩu thật.

## Vấn đề thực tế

Trang đặt vé cần đăng nhập. Bản đầu tiên chạy được ngay: tìm email, so mật khẩu, trả về một token. Rồi các câu hỏi tới dần:

- Ai đó chép được bảng `sessions`. Họ có vào được tài khoản của mọi người không?
- Trang báo "email không tồn tại". Người lạ có dò được ai là khách của mình không?
- An sửa số trên đường dẫn và thấy đơn của Bình. Vì sao không ai nhận ra API đó quên kiểm tra?

[Bảo mật cơ bản](/system-design/bao-mat) đã giải thích băm mật khẩu, salt, session và JWT là gì. Bài này đi vào cách làm, với session.

## Đăng ký

```sequence
b: Trình duyệt
s: Máy chủ
db: Database
b -> s: email, mật khẩu
s -> s: kiểm tra độ dài mật khẩu
s -> s: tạo salt, băm mật khẩu
s -> db: lưu email, salt, bản băm
db --> s: đã lưu, hoặc trùng email
s --> b: 201
caption: Mật khẩu gốc chỉ có mặt trong bộ nhớ của máy chủ, không vào database và không vào log.
```

**Chọn hàm băm.** [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) khuyên theo thứ tự dưới đây, kèm mức tối thiểu:

| Hàm | Mức tối thiểu | Dùng khi |
|---|---|---|
| Argon2id | 19 MiB RAM, 2 vòng, 1 luồng | Lựa chọn đầu tiên |
| scrypt | N = 2^17, r = 8, p = 1 | Không có Argon2id |
| bcrypt | cost 10 | Hệ thống cũ, không có hai hàm trên |
| PBKDF2 với HMAC-SHA256 | 600.000 vòng | Phải theo chuẩn FIPS-140 |

**Lưu tham số cạnh bản băm.** Vài năm nữa bạn sẽ tăng số vòng. Bản băm cũ phải kiểm tra bằng số vòng cũ, rồi băm lại bằng mức mới ngay lúc người đó đăng nhập đúng, vì chỉ khi ấy bạn mới có mật khẩu gốc.

**Để database chặn email trùng** bằng ràng buộc `UNIQUE`. Hỏi trước rồi mới ghi thì hai request cùng lúc vẫn lọt qua.

**Độ dài quan trọng hơn ký tự lạ.** OWASP coi mật khẩu dưới 15 ký tự là yếu nếu không có xác thực hai lớp, và khuyên cho phép ít nhất 64 ký tự. Nên chặn thêm những mật khẩu đã bị lộ. Riêng bcrypt chỉ đọc 72 byte đầu, mà một chữ tiếng Việt có dấu chiếm 2 đến 3 byte.

## Đăng nhập

```sequence
b: Trình duyệt
s: Máy chủ
db: Database
b -> s: email, mật khẩu
s -> db: tìm theo email
db --> s: salt và bản băm
s -> s: băm lại rồi so sánh
s -> s: tạo token ngẫu nhiên
s -> db: lưu SHA-256 của token, hạn
s --> b: cookie chứa token
note b,s: Các request sau
b -> s: xem đơn 55, kèm cookie
s -> db: tìm phiên theo SHA-256
s -> db: tìm đơn 55 của An
s --> b: 200
caption: Token gốc chỉ nằm ở trình duyệt. Database chỉ giữ bản băm của nó.
```

**So sánh trong thời gian cố định.** Phép so sánh thường dừng ở byte khác nhau đầu tiên, nên thời gian chạy hé lộ đã đúng được bao nhiêu. Ngôn ngữ nào cũng có sẵn hàm so sánh luôn đi hết chuỗi. Hãy dùng nó cho mọi giá trị bí mật.

**Sai email hay sai mật khẩu đều trả lời như nhau**: cùng mã 401, cùng câu chữ, và gần như cùng thời gian. Nếu không thấy email mà trả lời ngay, phản hồi nhanh hơn hẳn và người dò sẽ biết. Vì vậy ví dụ bên dưới vẫn băm với một bản băm giả.

Trang đăng ký cũng có thể lộ điều này khi báo "email đã được dùng". Nếu danh sách khách hàng là chuyện nhạy cảm, hãy luôn trả "hãy kiểm tra hộp thư" rồi nói rõ trong email.

**Giới hạn số lần thử.** Đếm theo hai khóa:

- **Theo email được gõ vào**, kể cả email không tồn tại. Cách này chặn việc dò một tài khoản từ nhiều máy.
- **Theo IP**, để chặn một máy thử một mật khẩu trên nhiều tài khoản.

Quá ngưỡng thì trả 429 và bắt chờ lâu dần, ví dụ 1 phút, 2 phút, 4 phút. Đừng khóa hẳn, vì kẻ xấu chỉ cần cố ý gõ sai là khóa được tài khoản của người khác. Cách đếm có ở [Rate limiting](/system-design/rate-limiting).

## Session

Token phải đến từ bộ sinh số ngẫu nhiên dành cho bảo mật, không phải `Math.random()` hay thời gian hiện tại. Ví dụ dùng 32 byte.

```sql
CREATE TABLE sessions (
  token_hash   BYTEA PRIMARY KEY,
  user_id      BIGINT NOT NULL REFERENCES users(id),
  last_seen_at TIMESTAMPTZ NOT NULL,
  expires_at   TIMESTAMPTZ NOT NULL
);
```

**Chỉ lưu bản băm của token.** Ai đọc trộm được bảng này cũng không có token để gửi lên. Ở đây SHA-256 là đủ, dù nó quá nhanh với mật khẩu: mật khẩu do người đặt nên đoán được, còn 32 byte ngẫu nhiên thì không.

**Hết hạn theo hai mốc**, và máy chủ là bên kiểm tra:

- Không hoạt động quá lâu, ví dụ 30 phút.
- Tổng thời gian từ lúc đăng nhập, ví dụ 8 giờ, dù vẫn đang dùng.

Trang quản trị nên đặt ngắn hơn trang của khách.

**Thu hồi là xóa dòng.** Đăng xuất thì xóa phiên đó. Đổi mật khẩu hoặc khóa tài khoản thì xóa mọi phiên của người đó. Mỗi lần đăng nhập phải tạo token mới, không dùng lại token có từ trước.

Cookie chứa token cần các thuộc tính trong mục [Để token ở đâu](/system-design/bao-mat#để-token-ở-đâu).

## Phân quyền

Có hai loại quyền, và phần lớn hệ thống cần cả hai:

| Loại | Câu hỏi | Ví dụ |
|---|---|---|
| Theo vai trò | Loại người dùng này có được làm việc này không? | Chỉ ban tổ chức được tạo sự kiện |
| Theo quyền sở hữu | Dữ liệu này có phải của người này không? | An chỉ xem được đơn của An |

Vai trò đọc từ database qua phiên đăng nhập. Nếu API đăng ký nhận cả trường `role` từ body, ai cũng tự phong mình làm quản trị được.

### Trả 401, 403 hay 404

| Tình huống | Mã |
|---|---|
| Chưa đăng nhập, hoặc phiên đã hết | 401 |
| Khách thường gọi API tạo sự kiện | 403 |
| An xem đơn của Bình | 404 |
| Đơn không tồn tại | 404 |

API tạo sự kiện không phải bí mật, nên 403 giúp người gọi hiểu vì sao bị chặn. Còn với đơn của Bình, 403 xác nhận rằng đơn đó có thật. Hai trường hợp 404 phải giống hệt nhau, kể cả nội dung.

### Đặt kiểm tra ở đâu để không quên

Lỗi thường không phải là kiểm tra sai, mà là **quên** ở API thứ 30. Hãy sắp xếp để quên thì bị từ chối, chứ không phải được cho qua:

1. **Đăng nhập: ở lớp ngoài cùng.** Mọi đường dẫn đều cần đăng nhập, trừ danh sách công khai được ghi rõ.
2. **Vai trò: khai báo ngay cạnh đường dẫn**, hoặc ở đầu hàm nghiệp vụ nếu hàm đó được gọi từ nhiều nơi.
3. **Quyền sở hữu: trong câu truy vấn.** Hàm đọc đơn bắt buộc nhận mã người dùng, như `findOwned` trong ví dụ. Không có hàm `findById` thì không ai gọi nhầm.
4. **Test cho từng API:** dùng phiên của An, gọi vào dữ liệu của Bình, phải nhận 404.

```sql
SELECT id, created_at, cancelled_at FROM bookings WHERE id = $1 AND user_id = $2;
```

Nhân viên hỗ trợ cần xem mọi đơn thì viết một hàm riêng, có kiểm tra vai trò và ghi lại ai đã xem. Đừng thêm ngoại lệ vào hàm của khách.

## Ví dụ

Phần hiện sẵn là đăng nhập và kiểm tra quyền sở hữu. Dữ liệu nằm trong bộ nhớ, mỗi hàm của `Api` ứng với một API. An có đơn 55, Bình có đơn 56.

```java
// AuthDemo.java
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

class AuthDemo {
    public static void main(String[] args) {
        Api api = new Api(new Auth(), new Bookings());
        show("Đăng ký An", api.register("an@example.com", "ve hang dau thang nam"));
        show("Đăng ký Bình", api.register("binh@example.com", "di xem nhac cuoi tuan"));
        show("Sai mật khẩu", api.login("an@example.com", "doan bua"));
        show("Sai email", api.login("la@example.com", "doan bua"));

        Reply login = api.login("an@example.com", "ve hang dau thang nam");
        System.out.println("Đăng nhập đúng: " + login.status()); // không in token
        String token = login.body();

        show("Đơn 55 của An", api.getBooking(token, 55));
        show("Đơn 56 của Bình", api.getBooking(token, 56));
        show("Đơn 99 không có", api.getBooking(token, 99));
        show("Đăng xuất", api.logout(token));
        show("Đơn 55 với token cũ", api.getBooking(token, 55));
    }

    static void show(String step, Reply reply) {
        System.out.println(step + ": " + reply.status() + " " + reply.body());
    }
}

record Reply(int status, String body) {}
record PasswordHash(int iterations, byte[] salt, byte[] hash) {}
record User(int id, PasswordHash password) {}
record Session(int userId, Instant expiresAt) {}
record Booking(int id, int userId, String seats) {}

class Secrets {
    private static final SecureRandom RANDOM = new SecureRandom();

    static byte[] randomBytes(int size) {
        byte[] bytes = new byte[size];
        RANDOM.nextBytes(bytes);
        return bytes;
    }

    static PasswordHash hashPassword(String password) {
        byte[] salt = randomBytes(16);
        return new PasswordHash(600_000, salt, derive(password, salt, 600_000));
    }

    static boolean matches(String password, PasswordHash stored) {
        byte[] actual = derive(password, stored.salt(), stored.iterations());
        return MessageDigest.isEqual(actual, stored.hash()); // so sánh thời gian cố định
    }

    private static byte[] derive(String password, byte[] salt, int iterations) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, 256);
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException error) {
            throw new IllegalStateException(error);
        }
    }

    static String newToken() {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes(32));
    }

    static String hashToken(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(digest);
        } catch (GeneralSecurityException error) {
            throw new IllegalStateException(error);
        }
    }
}

class Auth {
    private static final Duration LIFETIME = Duration.ofHours(8);
    private final Map<String, User> users = new HashMap<>();
    private final Map<String, Session> sessions = new HashMap<>(); // khóa là bản băm của token
    private final PasswordHash decoy = Secrets.hashPassword(Secrets.newToken());

    boolean register(String email, String password) {
        User user = new User(users.size() + 1, Secrets.hashPassword(password));
        return users.putIfAbsent(email, user) == null;
    }

    // [chính]
    Optional<String> login(String email, String password) {
        User user = users.get(email);
        // Email lạ vẫn phải băm, để thời gian trả lời không tố cáo
        boolean correct = Secrets.matches(password, user == null ? decoy : user.password());
        if (user == null || !correct) return Optional.empty();

        String token = Secrets.newToken();
        sessions.put(Secrets.hashToken(token), new Session(user.id(), Instant.now().plus(LIFETIME)));
        return Optional.of(token);
    }
    // [/chính]

    Optional<Integer> userIdOf(String token) {
        Session session = sessions.get(Secrets.hashToken(token));
        if (session == null || !Instant.now().isBefore(session.expiresAt())) return Optional.empty();
        return Optional.of(session.userId());
    }

    void logout(String token) {
        sessions.remove(Secrets.hashToken(token));
    }
}

class Bookings {
    private final Map<Integer, Booking> rows = Map.of(
            55, new Booking(55, 1, "A10, A11"),
            56, new Booking(56, 2, "B01"));

    // [chính]
    /** Không phải chủ đơn thì coi như không tìm thấy. */
    Optional<Booking> findOwned(int id, int userId) {
        return Optional.ofNullable(rows.get(id)).filter(booking -> booking.userId() == userId);
    }
    // [/chính]
}

class Api {
    private final Auth auth;
    private final Bookings bookings;

    Api(Auth auth, Bookings bookings) {
        this.auth = auth;
        this.bookings = bookings;
    }

    Reply register(String email, String password) {
        return auth.register(email, password) ? new Reply(201, "đã tạo tài khoản") : new Reply(409, "email đã được dùng");
    }

    Reply login(String email, String password) {
        return auth.login(email, password)
                .map(token -> new Reply(200, token))
                .orElse(new Reply(401, "email hoặc mật khẩu không đúng"));
    }

    // [chính]
    Reply getBooking(String token, int id) {
        Optional<Integer> userId = auth.userIdOf(token);
        if (userId.isEmpty()) return new Reply(401, "cần đăng nhập");
        return bookings.findOwned(id, userId.get())
                .map(booking -> new Reply(200, "ghế " + booking.seats()))
                .orElse(new Reply(404, "không tìm thấy đơn"));
    }
    // [/chính]

    Reply logout(String token) {
        auth.logout(token);
        return new Reply(200, "đã đăng xuất");
    }
}
```

```text
Đăng ký An: 201 đã tạo tài khoản
Đăng ký Bình: 201 đã tạo tài khoản
Sai mật khẩu: 401 email hoặc mật khẩu không đúng
Sai email: 401 email hoặc mật khẩu không đúng
Đăng nhập đúng: 200
Đơn 55 của An: 200 ghế A10, A11
Đơn 56 của Bình: 404 không tìm thấy đơn
Đơn 99 không có: 404 không tìm thấy đơn
Đăng xuất: 200 đã đăng xuất
Đơn 55 với token cũ: 401 cần đăng nhập
```

```typescript
// auth-demo.ts
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

interface Reply { status: number; body: string }
interface PasswordHash { cost: number; salt: Buffer; hash: Buffer }
interface User { id: number; password: PasswordHash }
interface Session { userId: number; expiresAt: number }
interface Booking { id: number; userId: number; seats: string }

/** Bản bất đồng bộ, để máy chủ vẫn nhận request khác trong lúc băm. */
function derive(password: string, salt: Buffer, cost: number): Promise<Buffer> {
  // scrypt cần 128 * N * r byte, tức 128 MiB, vượt mức mặc định của Node
  const options = { N: cost, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, options, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

async function hashPassword(password: string): Promise<PasswordHash> {
  const cost = 2 ** 17;
  const salt = randomBytes(16);
  return { cost, salt, hash: await derive(password, salt, cost) };
}

async function matches(password: string, stored: PasswordHash): Promise<boolean> {
  const actual = await derive(password, stored.salt, stored.cost);
  return timingSafeEqual(actual, stored.hash); // so sánh thời gian cố định
}

const newToken = () => randomBytes(32).toString('base64url');
const hashToken = (token: string) => createHash('sha256').update(token).digest('base64');

class Auth {
  static #lifetime = 8 * 60 * 60 * 1000;
  #users = new Map<string, User>();
  #sessions = new Map<string, Session>(); // khóa là bản băm của token
  #decoy = hashPassword(newToken());

  async register(email: string, password: string): Promise<boolean> {
    const hashed = await hashPassword(password);
    if (this.#users.has(email)) return false;
    this.#users.set(email, { id: this.#users.size + 1, password: hashed });
    return true;
  }

  // [chính]
  async login(email: string, password: string): Promise<string | undefined> {
    const user = this.#users.get(email);
    // Email lạ vẫn phải băm, để thời gian trả lời không tố cáo
    const correct = await matches(password, user?.password ?? (await this.#decoy));
    if (!user || !correct) return undefined;

    const token = newToken();
    this.#sessions.set(hashToken(token), { userId: user.id, expiresAt: Date.now() + Auth.#lifetime });
    return token;
  }
  // [/chính]

  userIdOf(token: string): number | undefined {
    const session = this.#sessions.get(hashToken(token));
    if (!session || Date.now() >= session.expiresAt) return undefined;
    return session.userId;
  }

  logout(token: string): void {
    this.#sessions.delete(hashToken(token));
  }
}

class Bookings {
  #rows = new Map<number, Booking>([
    [55, { id: 55, userId: 1, seats: 'A10, A11' }],
    [56, { id: 56, userId: 2, seats: 'B01' }],
  ]);

  // [chính]
  /** Không phải chủ đơn thì coi như không tìm thấy. */
  findOwned(id: number, userId: number): Booking | undefined {
    const booking = this.#rows.get(id);
    return booking?.userId === userId ? booking : undefined;
  }
  // [/chính]
}

class Api {
  #auth: Auth;
  #bookings: Bookings;

  constructor(auth: Auth, bookings: Bookings) {
    this.#auth = auth;
    this.#bookings = bookings;
  }

  async register(email: string, password: string): Promise<Reply> {
    const created = await this.#auth.register(email, password);
    return created ? { status: 201, body: 'đã tạo tài khoản' } : { status: 409, body: 'email đã được dùng' };
  }

  async login(email: string, password: string): Promise<Reply> {
    const token = await this.#auth.login(email, password);
    return token ? { status: 200, body: token } : { status: 401, body: 'email hoặc mật khẩu không đúng' };
  }

  // [chính]
  getBooking(token: string, id: number): Reply {
    const userId = this.#auth.userIdOf(token);
    if (userId === undefined) return { status: 401, body: 'cần đăng nhập' };
    const booking = this.#bookings.findOwned(id, userId);
    return booking ? { status: 200, body: `ghế ${booking.seats}` } : { status: 404, body: 'không tìm thấy đơn' };
  }
  // [/chính]

  logout(token: string): Reply {
    this.#auth.logout(token);
    return { status: 200, body: 'đã đăng xuất' };
  }
}

const show = (step: string, reply: Reply) => console.log(`${step}: ${reply.status} ${reply.body}`);

async function main(): Promise<void> {
  const api = new Api(new Auth(), new Bookings());
  show('Đăng ký An', await api.register('an@example.com', 've hang dau thang nam'));
  show('Đăng ký Bình', await api.register('binh@example.com', 'di xem nhac cuoi tuan'));
  show('Sai mật khẩu', await api.login('an@example.com', 'doan bua'));
  show('Sai email', await api.login('la@example.com', 'doan bua'));

  const login = await api.login('an@example.com', 've hang dau thang nam');
  console.log(`Đăng nhập đúng: ${login.status}`); // không in token
  const token = login.body;

  show('Đơn 55 của An', api.getBooking(token, 55));
  show('Đơn 56 của Bình', api.getBooking(token, 56));
  show('Đơn 99 không có', api.getBooking(token, 99));
  show('Đăng xuất', api.logout(token));
  show('Đơn 55 với token cũ', api.getBooking(token, 55));
}

main();
```

```text
Đăng ký An: 201 đã tạo tài khoản
Đăng ký Bình: 201 đã tạo tài khoản
Sai mật khẩu: 401 email hoặc mật khẩu không đúng
Sai email: 401 email hoặc mật khẩu không đúng
Đăng nhập đúng: 200
Đơn 55 của An: 200 ghế A10, A11
Đơn 56 của Bình: 404 không tìm thấy đơn
Đơn 99 không có: 404 không tìm thấy đơn
Đăng xuất: 200 đã đăng xuất
Đơn 55 với token cũ: 401 cần đăng nhập
```

```python
# auth_demo.py
import hashlib
import hmac
import secrets
import time
from typing import NamedTuple, Optional


class Reply(NamedTuple):
    status: int
    body: str


class PasswordHash(NamedTuple):
    iterations: int
    salt: bytes
    hash: bytes


class User(NamedTuple):
    id: int
    password: PasswordHash


class Session(NamedTuple):
    user_id: int
    expires_at: float


class Booking(NamedTuple):
    id: int
    user_id: int
    seats: str


def derive(password: str, salt: bytes, iterations: int) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iterations)


def hash_password(password: str) -> PasswordHash:
    salt = secrets.token_bytes(16)
    return PasswordHash(600_000, salt, derive(password, salt, 600_000))


def matches(password: str, stored: PasswordHash) -> bool:
    actual = derive(password, stored.salt, stored.iterations)
    return hmac.compare_digest(actual, stored.hash)  # so sánh thời gian cố định


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class Auth:
    LIFETIME = 8 * 60 * 60

    def __init__(self) -> None:
        self._users: dict[str, User] = {}
        self._sessions: dict[str, Session] = {}  # khóa là bản băm của token
        self._decoy = hash_password(secrets.token_urlsafe(32))

    def register(self, email: str, password: str) -> bool:
        hashed = hash_password(password)
        if email in self._users:
            return False
        self._users[email] = User(len(self._users) + 1, hashed)
        return True

    # [chính]
    def login(self, email: str, password: str) -> Optional[str]:
        user = self._users.get(email)
        # Email lạ vẫn phải băm, để thời gian trả lời không tố cáo
        correct = matches(password, user.password if user else self._decoy)
        if user is None or not correct:
            return None

        token = secrets.token_urlsafe(32)
        self._sessions[hash_token(token)] = Session(user.id, time.time() + self.LIFETIME)
        return token
    # [/chính]

    def user_id_of(self, token: str) -> Optional[int]:
        session = self._sessions.get(hash_token(token))
        if session is None or time.time() >= session.expires_at:
            return None
        return session.user_id

    def logout(self, token: str) -> None:
        self._sessions.pop(hash_token(token), None)


class Bookings:
    def __init__(self) -> None:
        self._rows = {
            55: Booking(55, 1, "A10, A11"),
            56: Booking(56, 2, "B01"),
        }

    # [chính]
    def find_owned(self, booking_id: int, user_id: int) -> Optional[Booking]:
        """Không phải chủ đơn thì coi như không tìm thấy."""
        booking = self._rows.get(booking_id)
        return booking if booking and booking.user_id == user_id else None
    # [/chính]


class Api:
    def __init__(self, auth: Auth, bookings: Bookings) -> None:
        self._auth = auth
        self._bookings = bookings

    def register(self, email: str, password: str) -> Reply:
        if self._auth.register(email, password):
            return Reply(201, "đã tạo tài khoản")
        return Reply(409, "email đã được dùng")

    def login(self, email: str, password: str) -> Reply:
        token = self._auth.login(email, password)
        if token is None:
            return Reply(401, "email hoặc mật khẩu không đúng")
        return Reply(200, token)

    # [chính]
    def get_booking(self, token: str, booking_id: int) -> Reply:
        user_id = self._auth.user_id_of(token)
        if user_id is None:
            return Reply(401, "cần đăng nhập")
        booking = self._bookings.find_owned(booking_id, user_id)
        if booking is None:
            return Reply(404, "không tìm thấy đơn")
        return Reply(200, f"ghế {booking.seats}")
    # [/chính]

    def logout(self, token: str) -> Reply:
        self._auth.logout(token)
        return Reply(200, "đã đăng xuất")


def show(step: str, reply: Reply) -> None:
    print(f"{step}: {reply.status} {reply.body}")


api = Api(Auth(), Bookings())
show("Đăng ký An", api.register("an@example.com", "ve hang dau thang nam"))
show("Đăng ký Bình", api.register("binh@example.com", "di xem nhac cuoi tuan"))
show("Sai mật khẩu", api.login("an@example.com", "doan bua"))
show("Sai email", api.login("la@example.com", "doan bua"))

login = api.login("an@example.com", "ve hang dau thang nam")
print(f"Đăng nhập đúng: {login.status}")  # không in token
token = login.body

show("Đơn 55 của An", api.get_booking(token, 55))
show("Đơn 56 của Bình", api.get_booking(token, 56))
show("Đơn 99 không có", api.get_booking(token, 99))
show("Đăng xuất", api.logout(token))
show("Đơn 55 với token cũ", api.get_booking(token, 55))
```

```text
Đăng ký An: 201 đã tạo tài khoản
Đăng ký Bình: 201 đã tạo tài khoản
Sai mật khẩu: 401 email hoặc mật khẩu không đúng
Sai email: 401 email hoặc mật khẩu không đúng
Đăng nhập đúng: 200
Đơn 55 của An: 200 ghế A10, A11
Đơn 56 của Bình: 404 không tìm thấy đơn
Đơn 99 không có: 404 không tìm thấy đơn
Đăng xuất: 200 đã đăng xuất
Đơn 55 với token cũ: 401 cần đăng nhập
```

```php
<?php
// auth-demo.php
declare(strict_types=1);

class Reply
{
    public function __construct(public readonly int $status, public readonly string $body) {}
}

/** Kết quả đã chứa sẵn tên thuật toán, cost và salt. */
function hashPassword(string $password): string
{
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
}

function newToken(): string
{
    return bin2hex(random_bytes(32));
}

function hashToken(string $token): string
{
    return hash('sha256', $token);
}

class Auth
{
    private const LIFETIME = 8 * 60 * 60;
    private array $users = [];
    private array $sessions = []; // khóa là bản băm của token
    private string $decoy;

    public function __construct()
    {
        $this->decoy = hashPassword(newToken());
    }

    public function register(string $email, string $password): bool
    {
        $hashed = hashPassword($password);
        if (isset($this->users[$email])) return false;
        $this->users[$email] = ['id' => count($this->users) + 1, 'password' => $hashed];
        return true;
    }

    // [chính]
    public function login(string $email, string $password): ?string
    {
        $user = $this->users[$email] ?? null;
        // Email lạ vẫn phải băm, để thời gian trả lời không tố cáo
        // password_verify tự so sánh trong thời gian cố định
        $correct = password_verify($password, $user['password'] ?? $this->decoy);
        if ($user === null || !$correct) return null;

        $token = newToken();
        $this->sessions[hashToken($token)] = ['userId' => $user['id'], 'expiresAt' => time() + self::LIFETIME];
        return $token;
    }
    // [/chính]

    public function userIdOf(string $token): ?int
    {
        $session = $this->sessions[hashToken($token)] ?? null;
        if ($session === null || time() >= $session['expiresAt']) return null;
        return $session['userId'];
    }

    public function logout(string $token): void
    {
        unset($this->sessions[hashToken($token)]);
    }
}

class Bookings
{
    private array $rows = [
        55 => ['userId' => 1, 'seats' => 'A10, A11'],
        56 => ['userId' => 2, 'seats' => 'B01'],
    ];

    // [chính]
    /** Không phải chủ đơn thì coi như không tìm thấy. */
    public function findOwned(int $id, int $userId): ?array
    {
        $booking = $this->rows[$id] ?? null;
        return $booking !== null && $booking['userId'] === $userId ? $booking : null;
    }
    // [/chính]
}

class Api
{
    public function __construct(private Auth $auth, private Bookings $bookings) {}

    public function register(string $email, string $password): Reply
    {
        return $this->auth->register($email, $password)
            ? new Reply(201, 'đã tạo tài khoản')
            : new Reply(409, 'email đã được dùng');
    }

    public function login(string $email, string $password): Reply
    {
        $token = $this->auth->login($email, $password);
        return $token === null ? new Reply(401, 'email hoặc mật khẩu không đúng') : new Reply(200, $token);
    }

    // [chính]
    public function getBooking(string $token, int $id): Reply
    {
        $userId = $this->auth->userIdOf($token);
        if ($userId === null) return new Reply(401, 'cần đăng nhập');
        $booking = $this->bookings->findOwned($id, $userId);
        return $booking === null ? new Reply(404, 'không tìm thấy đơn') : new Reply(200, "ghế {$booking['seats']}");
    }
    // [/chính]

    public function logout(string $token): Reply
    {
        $this->auth->logout($token);
        return new Reply(200, 'đã đăng xuất');
    }
}

function show(string $step, Reply $reply): void
{
    echo "$step: $reply->status $reply->body\n";
}

$api = new Api(new Auth(), new Bookings());
show('Đăng ký An', $api->register('an@example.com', 've hang dau thang nam'));
show('Đăng ký Bình', $api->register('binh@example.com', 'di xem nhac cuoi tuan'));
show('Sai mật khẩu', $api->login('an@example.com', 'doan bua'));
show('Sai email', $api->login('la@example.com', 'doan bua'));

$login = $api->login('an@example.com', 've hang dau thang nam');
echo "Đăng nhập đúng: $login->status\n"; // không in token
$token = $login->body;

show('Đơn 55 của An', $api->getBooking($token, 55));
show('Đơn 56 của Bình', $api->getBooking($token, 56));
show('Đơn 99 không có', $api->getBooking($token, 99));
show('Đăng xuất', $api->logout($token));
show('Đơn 55 với token cũ', $api->getBooking($token, 55));
```

```text
Đăng ký An: 201 đã tạo tài khoản
Đăng ký Bình: 201 đã tạo tài khoản
Sai mật khẩu: 401 email hoặc mật khẩu không đúng
Sai email: 401 email hoặc mật khẩu không đúng
Đăng nhập đúng: 200
Đơn 55 của An: 200 ghế A10, A11
Đơn 56 của Bình: 404 không tìm thấy đơn
Đơn 99 không có: 404 không tìm thấy đơn
Đăng xuất: 200 đã đăng xuất
Đơn 55 với token cũ: 401 cần đăng nhập
```

**Vì sao mỗi bản dùng một hàm băm khác nhau?** Ví dụ chỉ dùng thư viện có sẵn, mà mỗi ngôn ngữ có sẵn một thứ:

| Ngôn ngữ | Dùng trong ví dụ | Lý do |
|---|---|---|
| Java | PBKDF2, 600.000 vòng | JDK 17 không có Argon2, scrypt hay bcrypt |
| TypeScript | scrypt, N = 2^17 | Có sẵn trong `node:crypto` |
| Python | PBKDF2, 600.000 vòng | Có bản Python thiếu `hashlib.scrypt`, như bản 3.9 đi cùng Xcode trên macOS |
| PHP | bcrypt, cost 12 | Argon2id chỉ có khi PHP được build kèm nó |

Trong dự án thật, hãy cài một thư viện **Argon2id**, hoặc bcrypt nếu không có. Đo trên máy chủ của bạn rồi tăng chi phí tới mức còn chịu được. Nhớ tính cả RAM: scrypt ở mức trên cần 128 MiB mỗi lần băm, 100 lượt đăng nhập cùng lúc là khoảng 12,5 GiB.

Ví dụ còn thiếu: vai trò, kiểm tra độ dài mật khẩu, giới hạn số lần thử, hạn theo thời gian không hoạt động, và dọn các phiên đã hết hạn.

## Tự viết hay dùng có sẵn

Viết lại ví dụ này một lần để hiểu. Với người dùng thật, phần khó nằm ở những thứ đi kèm: quên mật khẩu, xác nhận email, xác thực hai lớp. Mỗi thứ là thêm một đường vào tài khoản.

| Cách | Hợp khi | Cái giá |
|---|---|---|
| Module đăng nhập của framework | Một ứng dụng, đăng nhập bằng email | Phải hiểu cấu hình mặc định |
| Đăng nhập qua Google hoặc bên khác (OpenID Connect) | Không muốn giữ mật khẩu | Phụ thuộc bên đó |
| Dịch vụ hoặc phần mềm quản lý danh tính, như Auth0, Keycloak | Nhiều ứng dụng dùng chung tài khoản, cần xác thực hai lớp | Trả tiền, hoặc tự vận hành thêm một hệ thống |

Không bao giờ tự nghĩ ra hàm băm hay cách ký token. Còn **quyền sở hữu thì luôn phải tự viết**: không dịch vụ nào biết đơn 56 là của Bình.

## Tự kiểm tra

<details>
<summary>1. Vì sao băm token bằng SHA-256 thì được, còn băm mật khẩu thì không?</summary>

Token là 32 byte ngẫu nhiên, thử nhanh tới đâu cũng không đoán ra. Mật khẩu do người đặt nên nằm trong một danh sách ngắn hơn nhiều, vì vậy cần hàm băm chậm để mỗi lần thử đều tốn kém.
</details>

<details>
<summary>2. Sai email và sai mật khẩu đã trả cùng một câu. Người lạ còn cách nào biết email có tài khoản không?</summary>

Còn. Đo thời gian: nếu email lạ được trả lời ngay mà không băm, phản hồi sẽ nhanh hơn hẳn. Ngoài ra còn trang đăng ký, trang quên mật khẩu, và giới hạn số lần thử nếu chỉ đếm cho email có thật.
</details>

<details>
<summary>3. Đồng nghiệp thêm API hủy đơn, dùng câu `UPDATE bookings SET cancelled_at = now() WHERE id = $1`. Thiếu gì, và làm sao để lần sau không thiếu?</summary>

Thiếu `AND user_id = $2`, nên ai đăng nhập cũng hủy được đơn của người khác. Hãy để mọi hàm đọc và ghi đơn bắt buộc nhận mã người dùng, và có test dùng phiên của An gọi vào đơn của Bình cho từng API.
</details>
