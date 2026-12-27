---
title: "Viết server không cần framework"
seoTitle: "Viết HTTP server không dùng framework bằng Java, TypeScript, Python, PHP"
description: "Tự viết một server nhỏ bằng thư viện có sẵn của ngôn ngữ, để biết framework đang làm giúp mình những việc gì."
hint: "nhận request, chọn hàm, trả lời"
group: "foundation"
order: 36
stage: 2
---

## Khái niệm

**Framework** là bộ khung làm sẵn những phần hay lặp lại khi viết backend: nhận request, chọn hàm xử lý, trả response. Bạn chỉ viết phần riêng của ứng dụng mình.

**HTTP server** là chương trình chờ request tới và gửi response lại. Ngôn ngữ nào cũng có thư viện để viết một server, không cần framework.

Trong thực tế bạn gần như luôn dùng framework. Bài này tự viết một server nhỏ, chỉ để hiểu framework làm gì phía sau. Bạn cần viết được code trước khi đọc. Người mới hãy đọc [HTTP là gì](/backend/http-la-gi).

## Vấn đề thực tế

Với framework, một API chỉ cần vài dòng. Nhưng khi nó trả 404 mà bạn chắc chắn mình đã viết đúng đường dẫn, bạn bắt đầu tìm từ đâu?

Cách nhanh nhất để hết mơ hồ là tự viết một server. Nó ngắn hơn bạn nghĩ.

## Cách giải quyết

Bỏ hết tiện ích đi, HTTP/1.1 là **chữ gửi qua mạng**. Trình duyệt gửi một đoạn chữ, server đọc nó và gửi lại một đoạn chữ khác:

```http
GET /events/1 HTTP/1.1
Host: localhost:8080

HTTP/1.1 200 OK
Content-Type: application/json

{"id":1,"name":"Dem nhac"}
```

Một server lặp lại ba bước: đọc method và đường dẫn, chọn hàm xử lý, viết phản hồi.

## Ví dụ

Chương trình dưới đây bật server, tự gọi ba request rồi tắt. Phần đáng chú ý nhất là hàm `handle`: nó chỉ nhận method và đường dẫn, trả về mã và nội dung, **không biết gì về mạng**.

```java
// ServerDemo.java
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;

class ServerDemo {
    record Reply(int status, String body) {}

    static final Map<String, String> EVENTS = Map.of("1", "Dem nhac");

    // [chính]
    static Reply handle(String method, String path) {
        if (!path.startsWith("/events/")) return new Reply(404, "{\"error\":\"not found\"}");
        if (!method.equals("GET")) return new Reply(405, "{\"error\":\"method not allowed\"}");
        String id = path.substring("/events/".length());
        String name = EVENTS.get(id);
        if (name == null) return new Reply(404, "{\"error\":\"not found\"}");
        return new Reply(200, "{\"id\":" + id + ",\"name\":\"" + name + "\"}");
    }
    // [/chính]

    public static void main(String[] args) throws Exception {
        // Cổng 0 nghĩa là để hệ điều hành chọn một cổng còn trống
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        // [chính]
        server.createContext("/", exchange -> {
            Reply reply = handle(exchange.getRequestMethod(), exchange.getRequestURI().getPath());
            byte[] body = reply.body().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(reply.status(), body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        // [/chính]
        server.start();

        call(server, "GET", "/events/1");
        call(server, "GET", "/events/9");
        call(server, "DELETE", "/events/1");
        server.stop(0);
    }

    static void call(HttpServer server, String method, String path) throws Exception {
        URI uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + path);
        HttpRequest request = HttpRequest.newBuilder(uri).method(method, HttpRequest.BodyPublishers.noBody()).build();
        HttpResponse<String> response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
        System.out.println(method + " " + path + " -> " + response.statusCode() + " " + response.body());
    }
}
```

```text
GET /events/1 -> 200 {"id":1,"name":"Dem nhac"}
GET /events/9 -> 404 {"error":"not found"}
DELETE /events/1 -> 405 {"error":"method not allowed"}
```

```typescript
// server-demo.ts
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

interface Reply {
  status: number;
  body: unknown;
}

const events = new Map([['1', 'Dem nhac']]);

// [chính]
function handle(method: string, path: string): Reply {
  if (!path.startsWith('/events/')) return { status: 404, body: { error: 'not found' } };
  if (method !== 'GET') return { status: 405, body: { error: 'method not allowed' } };
  const id = path.slice('/events/'.length);
  const name = events.get(id);
  if (name === undefined) return { status: 404, body: { error: 'not found' } };
  return { status: 200, body: { id: Number(id), name } };
}
// [/chính]

// [chính]
const server = createServer((request, response) => {
  const [path = '/'] = (request.url ?? '/').split('?');
  const reply = handle(request.method ?? 'GET', path);
  response.writeHead(reply.status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(reply.body));
});
// [/chính]

async function call(method: string, path: string): Promise<void> {
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${port}${path}`, { method });
  console.log(`${method} ${path} -> ${response.status} ${await response.text()}`);
}

// Cổng 0 nghĩa là để hệ điều hành chọn một cổng còn trống
server.listen(0, '127.0.0.1', async () => {
  await call('GET', '/events/1');
  await call('GET', '/events/9');
  await call('DELETE', '/events/1');
  server.close();
});
```

```text
GET /events/1 -> 200 {"id":1,"name":"Dem nhac"}
GET /events/9 -> 404 {"error":"not found"}
DELETE /events/1 -> 405 {"error":"method not allowed"}
```

```python
# server_demo.py
import json
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread
from urllib.parse import urlsplit

EVENTS = {"1": "Dem nhac"}


# [chính]
def handle(method: str, path: str) -> tuple[int, dict]:
    if not path.startswith("/events/"):
        return 404, {"error": "not found"}
    if method != "GET":
        return 405, {"error": "method not allowed"}
    event_id = path[len("/events/"):]
    if event_id not in EVENTS:
        return 404, {"error": "not found"}
    return 200, {"id": int(event_id), "name": EVENTS[event_id]}
# [/chính]


class Handler(BaseHTTPRequestHandler):
    # [chính]
    def reply(self) -> None:
        status, data = handle(self.command, urlsplit(self.path).path)
        body = json.dumps(data, separators=(",", ":")).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    # [/chính]

    do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = reply

    def log_message(self, *args) -> None:
        pass  # tắt log mặc định cho gọn


def call(port: int, method: str, path: str) -> None:
    connection = HTTPConnection("127.0.0.1", port)
    connection.request(method, path)
    response = connection.getresponse()
    print(f"{method} {path} -> {response.status} {response.read().decode()}")
    connection.close()


# Cổng 0 nghĩa là để hệ điều hành chọn một cổng còn trống
server = HTTPServer(("127.0.0.1", 0), Handler)
Thread(target=server.serve_forever, daemon=True).start()

call(server.server_port, "GET", "/events/1")
call(server.server_port, "GET", "/events/9")
call(server.server_port, "DELETE", "/events/1")
server.shutdown()
```

```text
GET /events/1 -> 200 {"id":1,"name":"Dem nhac"}
GET /events/9 -> 404 {"error":"not found"}
DELETE /events/1 -> 405 {"error":"method not allowed"}
```

```php
<?php
// server-demo.php
declare(strict_types=1);

const EVENTS = ['1' => 'Dem nhac'];

/** @return array{int, array<string, mixed>} */
// [chính]
function handle(string $method, string $path): array
{
    if (!str_starts_with($path, '/events/')) return [404, ['error' => 'not found']];
    if ($method !== 'GET') return [405, ['error' => 'method not allowed']];
    $id = substr($path, strlen('/events/'));
    if (!isset(EVENTS[$id])) return [404, ['error' => 'not found']];
    return [200, ['id' => (int) $id, 'name' => EVENTS[$id]]];
}
// [/chính]

// [chính]
/** Đọc một request dạng chữ, trả lời cũng bằng chữ. */
function serveOnce($server): void
{
    $connection = stream_socket_accept($server);
    [$method, $target] = explode(' ', fgets($connection));
    while (trim(fgets($connection)) !== '') {
        // bỏ qua các header, tới dòng trống là hết
    }
    [$status, $data] = handle($method, parse_url($target, PHP_URL_PATH));
    $body = json_encode($data);
    // Sau mã trạng thái phải có dấu cách, kể cả khi không ghi thêm chữ như "OK"
    fwrite($connection, "HTTP/1.1 $status \r\nContent-Type: application/json\r\nContent-Length: " . strlen($body) . "\r\n\r\n$body");
    fclose($connection);
}
// [/chính]

function call($server, string $method, string $path): void
{
    $client = stream_socket_client('tcp://' . stream_socket_get_name($server, false));
    fwrite($client, "$method $path HTTP/1.1\r\nHost: localhost\r\n\r\n");
    serveOnce($server);
    [$head, $body] = explode("\r\n\r\n", stream_get_contents($client));
    $status = explode(' ', strtok($head, "\r\n"))[1];
    echo "$method $path -> $status $body\n";
}

// Cổng 0 nghĩa là để hệ điều hành chọn một cổng còn trống
$server = stream_socket_server('tcp://127.0.0.1:0');
call($server, 'GET', '/events/1');
call($server, 'GET', '/events/9');
call($server, 'DELETE', '/events/1');
```

```text
GET /events/1 -> 200 {"id":1,"name":"Dem nhac"}
GET /events/9 -> 404 {"error":"not found"}
DELETE /events/1 -> 405 {"error":"method not allowed"}
```

:::php

Bản PHP đọc thẳng từ socket để bạn thấy HTTP đúng là chữ. Bình thường bạn không viết như vậy: PHP-FPM hoặc `php -S` nhận request, rồi chạy file PHP của bạn cho từng request một.

:::

## Framework làm giúp bạn những gì

Thử viết thêm vài API bằng cách trên, bạn sẽ sớm gặp những việc này:

| Bạn phải tự viết | Framework gọi là |
|---|---|
| Chuỗi `if` so đường dẫn và method | Routing |
| Đọc body, đổi JSON thành object | Body parsing |
| Kiểm tra trường bắt buộc, độ dài, khoảng giá trị | Validation |
| Việc lặp lại ở mọi API: ghi log, kiểm tra đăng nhập | Middleware hoặc filter |
| Đổi lỗi thành mã trạng thái | Exception handling |
| Tạo các object và nối chúng với nhau | Dependency injection |

Không mục nào bí ẩn. Khi framework báo lỗi lạ, hãy hỏi: nó đang ở bước nào trong bảng này?

## Những lỗi hay gặp

- **Cổng đang bận.** `Address already in use` nghĩa là một chương trình khác giữ cổng đó, thường là bản cũ chưa tắt.
- **Chỉ gọi được từ chính máy mình.** Server lắng nghe ở `127.0.0.1` thì máy khác không vào được. Trong container phải dùng `0.0.0.0`.
- **Không bắt lỗi trong một request.** Node.js có thể dừng cả server. Java và Python chỉ cắt kết nối, phía gọi không nhận được phản hồi nào. Hãy bắt lỗi ở ngoài cùng, trả về 500 và ghi log.
- **Phía gọi chờ mãi.** Có nhánh code nào đó quên gửi phản hồi.

## Đánh đổi

| | Tự viết | Dùng framework |
|---|---|---|
| Hiểu chuyện gì đang xảy ra | Rõ từng dòng | Phải học thêm |
| Tốc độ làm tính năng | Chậm dần khi có nhiều API | Nhanh |
| Bảo mật, trường hợp hiếm | Tự lo hết | Đã được nhiều người thử |

## Khi nào dùng

- Để học, và để viết công cụ rất nhỏ chỉ có một hai đường dẫn.

## Khi nào chưa cần

- Sản phẩm thật. Đừng tự viết phần đọc HTTP cho người dùng thật, vì có rất nhiều trường hợp hiếm và lỗ hổng mà thư viện đã xử lý.

## Tự kiểm tra

<details>
<summary>1. Vì sao tách `handle` khỏi phần nhận request?</summary>

Để test được mà không cần bật server: gọi `handle("GET", "/events/9")` rồi so kết quả là xong. Sau này chuyển sang framework, phần này cũng giữ lại được.
</details>

<details>
<summary>2. 404 và 405 khác nhau thế nào?</summary>

404 là không có tài nguyên ở đường dẫn đó. 405 là có đường dẫn nhưng không hỗ trợ method đang gọi. Phân biệt đúng giúp phía gọi biết mình sai địa chỉ hay sai cách gọi. Theo chuẩn, phản hồi 405 còn phải kèm header `Allow` ghi các method được hỗ trợ, ví dụ `Allow: GET`. Ví dụ ở trên bỏ qua cho ngắn, bạn thử thêm vào.
</details>

<details>
<summary>3. Ví dụ này ghép JSON từ dữ liệu có sẵn. Tên sự kiện có dấu ngoặc kép thì sao?</summary>

Ghép chuỗi bằng tay sẽ tạo ra JSON hỏng. Hãy luôn dùng thư viện để tạo JSON. Bản Java ở trên ghép tay cho ngắn, vì JDK không có sẵn thư viện JSON.
</details>
