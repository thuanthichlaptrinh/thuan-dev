---
title: "Đưa lên máy chủ"
seoTitle: "Đưa backend lên máy chủ: Dockerfile nhiều bước, Compose, CI, HTTPS và sao lưu"
description: "Đóng gói ứng dụng thành image, để CI chạy test rồi build, đưa lên máy chủ, quay lại bản cũ trong vài phút và khôi phục được khi mất dữ liệu."
hint: "đóng gói, phát hành, quay lại, sao lưu"
group: "operations"
order: 71
stage: 6
---

## Khái niệm

**Deploy** là đưa ứng dụng từ máy của bạn lên một máy chủ, để người khác truy cập được.

| Khái niệm | Là gì |
|---|---|
| **VPS** | Máy chủ ảo bạn thuê, luôn bật và có địa chỉ riêng |
| **Docker** | Công cụ đóng gói ứng dụng cùng mọi thứ nó cần để chạy |
| **Image** | Gói đã đóng, dùng để chạy ở bất kỳ máy nào có Docker |
| **Container** | Một image đang chạy |
| **Docker Compose** | Chạy nhiều container cùng lúc, như ứng dụng và database |
| **Reverse proxy** | Chương trình đứng trước nhận request rồi chuyển vào ứng dụng, như Nginx |
| **CI/CD** | Tự động chạy test, đóng gói và deploy mỗi khi có code mới |

Bài này đi lần lượt qua từng bước.

## Vấn đề thực tế

Hệ thống đặt vé chạy tốt trên máy bạn. Bạn thuê một máy chủ, cài Node, chép code lên, rồi gõ lệnh chạy. Ứng dụng báo lỗi vì phiên bản Node khác. Sửa xong thì thiếu một biến môi trường. Tối đó bạn đóng cửa sổ SSH và trang web tắt theo.

Tuần sau, bản mới có lỗi. Bạn muốn quay lại bản cũ, nhưng code cũ trên máy chủ đã bị ghi đè.

## Cách giải quyết

Đóng gói ứng dụng cùng mọi thứ nó cần thành một **image**. Chạy image lên thì có một **container**. Image đã test là đúng image sẽ chạy thật, không cài lại gì trên máy chủ.

```flow
git: GitHub (external) @ 0,0.5 | push code
ci*: CI (worker) @ 1,0.5 | test, build
reg: Kho image (storage) @ 2,0.5 | thẻ theo commit
srv: Máy chủ (service) @ 3,0.5 | kéo và chạy
git -> ci
ci -> reg
reg -> srv
caption: Máy chủ chỉ kéo image đã test về chạy, không build và không cài thư viện.
```

## Dockerfile nhiều bước

Ví dụ dùng Node. Ngôn ngữ khác chỉ đổi image gốc và các lệnh cài, build.

```dockerfile
FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/migrations ./migrations
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/server.js"]
```

**Hai bước `FROM`.** Bước đầu cần trình biên dịch và thư viện để test. Bước sau chỉ chép kết quả sang. Image cuối nhỏ hơn, kéo về nhanh hơn, và có ít phần mềm để bị khai thác hơn.

**Thứ tự lệnh.** Docker giữ lại kết quả từng lệnh. Một lệnh có đầu vào thay đổi thì nó và mọi lệnh phía sau phải chạy lại. File khai báo thư viện ít đổi nên chép trước, code đổi liên tục nên chép sau. Nhờ vậy sửa một dòng code không phải cài lại toàn bộ thư viện.

**`USER node`.** Mặc định container chạy bằng root. Nếu kẻ tấn công chiếm được ứng dụng, họ có luôn quyền root trong container. Image Node có sẵn người dùng `node`. Image khác có thể phải tự tạo.

Thêm file `.dockerignore` để `COPY . .` không mang theo thứ thừa hoặc bí mật:

```text
.git
.env*
node_modules
dist
```

## Compose cho ứng dụng cùng database

Compose mô tả các container và cách chúng nối với nhau trong một file:

```yaml
# compose.yaml
services:
  db:
    image: postgres:18
    environment:
      POSTGRES_USER: ticketing
      POSTGRES_PASSWORD: ${DB_PASSWORD:?chưa đặt DB_PASSWORD}
      POSTGRES_DB: ticketing
    volumes:
      - db-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ticketing -d ticketing"]
      interval: 5s
      timeout: 3s
      retries: 10
    restart: unless-stopped

  migrate:
    image: ghcr.io/example/ticketing:${IMAGE_TAG:-dev}
    command: ["node", "dist/migrate.js"]
    profiles: ["tools"]
    environment:
      DATABASE_URL: postgres://ticketing:${DB_PASSWORD}@db:5432/ticketing
    depends_on:
      db:
        condition: service_healthy

  app:
    image: ghcr.io/example/ticketing:${IMAGE_TAG:-dev}
    build: .
    environment:
      DATABASE_URL: postgres://ticketing:${DB_PASSWORD}@db:5432/ticketing
    depends_on:
      db:
        condition: service_healthy
    stop_grace_period: 30s
    restart: unless-stopped

  proxy:
    image: caddy:2
    environment:
      SITE_ADDRESS: ${SITE_ADDRESS:-localhost}
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./caddy:/etc/caddy
      - caddy-data:/data
    restart: unless-stopped

volumes:
  db-data:
  caddy-data:
```

- **Tên dịch vụ là tên máy.** Ứng dụng gọi database bằng `db`, không phải `localhost`.
- **`service_healthy`** chờ PostgreSQL nhận được kết nối. Chỉ chờ container bật lên là chưa đủ.
- **Volume** giữ dữ liệu khi container bị thay. Từ bản 18, image postgres dùng `/var/lib/postgresql`. Bản 17 trở về trước phải gắn vào `/var/lib/postgresql/data`, gắn sai thì tạo lại container là mất dữ liệu.
- **`db` không có `ports`**, nên bên ngoài không gọi vào được. Đừng mở cổng rồi trông chờ `ufw`: cổng Docker mở ra không đi qua luật của nó.

Mật khẩu ở đây nằm trong một URL, nên hãy tạo nó chỉ gồm chữ và số, ví dụ bằng `openssl rand -hex 24`.

## HTTPS qua reverse proxy

Ứng dụng không cần tự lo chứng chỉ. Đặt một **reverse proxy** phía trước: nó nhận HTTPS rồi chuyển request vào trong. Với Caddy, file `caddy/Caddyfile` chỉ có ba dòng:

```text
{$SITE_ADDRESS} {
    reverse_proxy app:8080
}
```

Trỏ tên miền về IP máy chủ, mở cổng 80 và 443, đặt `SITE_ADDRESS` là tên miền đó. Caddy tự xin và gia hạn chứng chỉ, đồng thời chuyển HTTP sang HTTPS. Volume `caddy-data` giữ chứng chỉ, đừng xóa nó.

Muốn chạy nhiều bản ứng dụng phía sau, xem [Load balancer](/system-design/load-balancer).

## CI: test trước, build sau

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm test

  image:
    needs: test
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        with:
          context: .
          push: true
          tags: ghcr.io/example/ticketing:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

`needs: test` khiến test đỏ thì không có image. Pull request chỉ chạy test. Bộ [test với database thật](/backend/test-voi-database-that) chạy được ở đây vì máy `ubuntu-latest` có sẵn Docker.

Thay `example/ticketing` bằng tên của bạn, viết thường toàn bộ.

## Phát hành và quay lại

Mỗi image mang mã commit làm thẻ. Đừng phát hành bằng thẻ `latest`: thẻ đó bị ghi đè mỗi lần build, nên bạn không biết máy chủ đang chạy bản nào và cũng không còn bản trước để quay lại.

```bash
# deploy.sh
set -euo pipefail
export IMAGE_TAG="$1"

docker compose pull app
docker compose run --rm migrate
docker compose up -d --no-build
```

Bản mới có lỗi thì chạy `IMAGE_TAG=<mã commit cũ> docker compose up -d --no-build`. Không phải build lại, nên thường xong trong vòng một phút. Hãy ghi `IMAGE_TAG` đang chạy vào `.env` trên máy chủ, để lần gõ `docker compose up` sau dùng đúng bản đó.

Nếu kho image để riêng tư, máy chủ cần `docker login ghcr.io` một lần trước đó. Khi đã quen tay, thêm một job cuối trong CI gọi script này qua SSH.

### Chạy migration lúc nào

Chạy **một lần, trước khi bật bản mới**. Migration lỗi thì script dừng, bản cũ vẫn phục vụ. Nếu để mỗi bản ứng dụng tự chạy migration lúc khởi động, nhiều bản bật cùng lúc có thể tranh nhau.

Cách này đòi hỏi bản cũ vẫn chạy được trên bảng đã đổi. Việc quay lại cũng vậy, vì `deploy.sh` không hoàn tác migration. Xem cách chia nhỏ thay đổi ở bài [Migration](/backend/migration#đổi-bảng-khi-hệ-thống-đang-chạy).

## Tắt êm

Khi thay container, Docker gửi tín hiệu `SIGTERM`, chờ mặc định 10 giây rồi buộc dừng bằng `SIGKILL`. Nếu ứng dụng bỏ qua `SIGTERM`, người đang đặt vé nhận lỗi giữa chừng.

Khi nhận `SIGTERM`, ứng dụng cần:

1. Ngừng nhận kết nối mới.
2. Làm nốt các request đang xử lý, có giới hạn thời gian.
3. Đóng connection pool rồi thoát.

Hai chỗ hay sai:

- **Tín hiệu không tới nơi.** Viết `CMD npm start` thì tiến trình chính là shell hoặc npm, và chúng có thể không chuyển tín hiệu cho ứng dụng. Dùng dạng mảng gọi thẳng chương trình như Dockerfile ở trên.
- **Thời gian chờ quá ngắn.** `stop_grace_period` phải dài hơn thời gian ứng dụng cần để làm nốt việc.

Với một bản ứng dụng duy nhất, vẫn có vài giây gián đoạn lúc thay. Muốn không gián đoạn thì cần ít nhất hai bản, [thay lần lượt](/system-design/load-balancer#tắt-một-instance-mà-không-làm-rơi-request).

## Sao lưu và khôi phục thử

Volume không phải bản sao lưu. Đĩa hỏng hay ai đó gõ nhầm `DROP TABLE` thì volume mất theo.

```bash
docker compose exec -T db pg_dump -U ticketing -Fc ticketing > ticketing.dump
```

`-Fc` là dạng nén dùng với `pg_restore`. Lệnh này chạy được khi hệ thống đang phục vụ và cho ra dữ liệu tại một thời điểm nhất quán. Đặt lịch chạy mỗi ngày, rồi **chép file sang nơi khác**, không để cùng máy chủ.

Khôi phục thử vào một database mới, không đè lên bản thật:

```bash
docker compose exec -T db createdb -U ticketing ticketing_restore
docker compose exec -T db pg_restore -U ticketing -d ticketing_restore --exit-on-error < ticketing.dump
docker compose exec -T db psql -U ticketing -d ticketing_restore -c "SELECT count(*) FROM bookings"
```

Đếm số đơn là chưa đủ. Hãy thử chèn đơn thứ hai cho một ghế đã bán:

```text
ERROR:  duplicate key value violates unique constraint "uq_booking_items_active_seat"
DETAIL:  Key (seat_id)=(10) already exists.
```

Bị từ chối nghĩa là index cũng đã về đủ. Ba cái bẫy:

- `pg_dump` lỗi vẫn để lại một file 0 byte, vì shell tạo file trước khi chạy lệnh. Script sao lưu phải kiểm tra mã thoát.
- `pg_restore -t bookings` chỉ đưa về bảng và dữ liệu, **không** kèm khóa chính, index hay khóa ngoại, và không báo gì. Lỡ xóa một bảng thì nên khôi phục cả bản sao vào database mới, rồi chép dữ liệu cần lấy sang.
- `pg_dump` không kèm các tài khoản database. Lưu chúng riêng bằng `pg_dumpall --globals-only`.

Sao lưu mỗi ngày một lần nghĩa là có thể mất tới một ngày đơn hàng. Không chấp nhận được thì cần lưu liên tục (WAL archiving), hoặc dùng dịch vụ database có sẵn tính năng này.

## Đánh đổi

| Được | Mất |
|---|---|
| Bản đã test là bản chạy thật | Phải học Docker, thêm một lớp khi tìm lỗi |
| Quay lại bản cũ nhanh | Tốn chỗ lưu image, phải dọn định kỳ |
| Một file mô tả cả hệ thống | Tất cả nằm trên một máy, máy hỏng là ngừng |

## Khi nào chưa cần

- **Kubernetes.** Một máy chủ với Compose đủ cho nhiều dự án. Nghĩ tới nó khi phải chạy nhiều dịch vụ trên nhiều máy.
- **Tự vận hành database.** Có ngân sách thì dịch vụ database của nhà cung cấp cloud lo giúp sao lưu và cập nhật. Vẫn phải tự khôi phục thử.

## Tự kiểm tra

<details>
<summary>1. Bạn chuyển `COPY . .` lên trước `RUN npm ci`. Image vẫn chạy đúng, vậy mất gì?</summary>

Mất cache. Sửa bất kỳ file nào cũng làm lệnh `COPY` thay đổi, nên `npm ci` phía sau phải chạy lại. Mỗi lần build đều cài lại toàn bộ thư viện.
</details>

<details>
<summary>2. Bản mới có migration xóa cột `name`. Phát hành xong thấy lỗi, bạn chạy lại image cũ. Chuyện gì xảy ra?</summary>

Bản cũ báo lỗi vì vẫn đọc cột `name`. Quay lại image không quay lại database. Chỉ xóa cột ở một lần phát hành sau, khi không còn bản nào dùng tới nó.
</details>

<details>
<summary>3. Script sao lưu chạy đều mỗi đêm trong sáu tháng, chưa từng báo lỗi. Đã yên tâm chưa?</summary>

Chưa. File có thể rỗng, thiếu bảng, hoặc nằm trên chính chiếc đĩa sắp hỏng. Chỉ khi khôi phục thử vào một database khác, kiểm tra dữ liệu và ràng buộc, bạn mới biết bản sao dùng được. Lần thử đó cũng cho biết việc khôi phục mất bao lâu.
</details>
