---
title: "Linux cần biết"
seoTitle: "Linux cho backend: khái niệm cơ bản, lệnh hay dùng, xử lý server lỗi"
description: "Terminal, shell, quyền, tiến trình, cổng là gì, các lệnh đi kèm, và cách tìm ra vì sao server không trả lời."
hint: "khái niệm, lệnh hay dùng, tìm lỗi server"
group: "operations"
order: 70
stage: 6
---

## Khái niệm

**Linux** là một hệ điều hành, tức phần mềm quản lý phần cứng và chạy các chương trình khác, giống vai trò của Windows và macOS.

Phần lớn máy chủ web chạy Linux. **Máy chủ** là máy tính luôn bật để phục vụ các máy khác, thường không có màn hình. Người làm backend điều khiển nó bằng cách gõ lệnh, để đưa ứng dụng lên, xem nó chạy ra sao và tìm lỗi.

## Terminal, shell và SSH

- **Terminal** là cửa sổ để gõ lệnh và xem kết quả.
- **Shell** là chương trình đọc dòng lệnh bạn gõ rồi chạy nó. Hay gặp nhất là `bash` và `zsh`.
- **SSH** là cách mở một shell trên máy khác qua mạng, có mã hóa.

SSH đăng nhập được bằng mật khẩu, nhưng nên dùng **khóa**. Khóa gồm hai file: file bí mật ở lại máy bạn, file công khai đưa lên máy chủ. Đừng gửi file bí mật cho ai.

## File và thư mục

Mọi thứ nằm trong một cây thư mục, bắt đầu từ `/`. Vị trí của một file gọi là **đường dẫn**, như `/var/log/app.log`.

| Thư mục | Thường chứa |
|---|---|
| `/home` | Thư mục riêng của từng người dùng |
| `/etc` | File cấu hình |
| `/var/log` | **Log**, tức nhật ký chương trình tự ghi khi chạy |

## Người dùng và quyền

Một máy Linux có nhiều **người dùng**. Người dùng `root` làm được mọi việc. Các ứng dụng nên chạy bằng người dùng riêng, vì ứng dụng chạy bằng `root` mà bị chiếm thì mất cả máy.

Mỗi file có một chủ và một nhóm. **Quyền** cho biết ai được đọc, ghi, hay chạy file đó. Lỗi `Permission denied` nghĩa là người dùng hiện tại không có quyền cần thiết.

`sudo` đặt trước một lệnh để chạy lệnh đó bằng quyền `root`.

## Tiến trình, cổng và dịch vụ

- **Tiến trình** là một chương trình đang chạy. Mỗi tiến trình có một số hiệu, gọi là **PID**.
- **Cổng** là con số giúp máy biết kết nối gửi tới tiến trình nào. Web thường dùng cổng 80 và 443. Hai chương trình thường không dùng chung được một cổng.
- **Dịch vụ** là tiến trình chạy nền lâu dài, như web server hay database. Trên nhiều bản Linux, **systemd** lo việc bật, tắt và chạy lại các dịch vụ.
- **Biến môi trường** là giá trị đưa vào tiến trình lúc nó khởi động, như địa chỉ database. Đổi giá trị thì phải khởi động lại mới có tác dụng.

## Các lệnh cơ bản

**Đi lại và xem file.** Ba lệnh này thử được ngay trên macOS:

```bash
pwd
ls -l
cd /var/log
```

`pwd` cho biết bạn đang ở thư mục nào. `ls -l` liệt kê file kèm quyền, chủ và kích thước. `cd` chuyển sang thư mục khác.

```bash
less app.log
tail -f app.log
grep -n -i error app.log
```

`less` mở file để xem, bấm `q` để thoát. `tail -f` hiện dòng mới ngay khi được ghi, bấm Ctrl+C để dừng. `grep` lọc ra dòng có chữ "error", `-n` kèm số dòng, `-i` không phân biệt hoa thường.

**Vào máy chủ bằng khóa:**

```bash
ssh-keygen -t ed25519
ssh-copy-id an@203.0.113.10
ssh an@203.0.113.10
```

Hai lệnh đầu chỉ làm một lần: tạo khóa, rồi chép phần công khai lên máy chủ. Lệnh thứ ba là đăng nhập. `an` là tên người dùng, sau `@` là địa chỉ máy.

**Đổi chủ và quyền:**

```bash
sudo chown myapp .env
sudo chmod 600 .env
```

`chown` đổi chủ của file thành người dùng `myapp`. `chmod 600` là chỉ chủ được đọc và ghi. Đừng dùng `chmod 777`, vì nó cho mọi người dùng trên máy sửa file.

**Xem tiến trình và cổng:**

```bash
sudo ss -ltnp
ps -fp 4182
kill 4182
```

`ss -ltnp` liệt kê các cổng đang mở kèm PID. `ps -fp` cho biết tiến trình đó là gì, do ai chạy. `kill` yêu cầu nó dừng. Chỉ dùng `kill -9` khi nó không chịu dừng, vì nó sẽ không kịp dọn dẹp.

**Trước khi xóa:** lệnh `rm` xóa luôn, không có thùng rác. Chạy `ls` với đúng đường dẫn đó trước để chắc là đúng file.

## Ví dụ

Trang web của ứng dụng `myapp` không mở được. Kiểm tra từ ngoài vào trong, theo đường đi của một yêu cầu:

```flow
you: Máy bạn (client) @ 0,0.5
p: Proxy (balancer) @ 1,0.5 | nhận từ ngoài
app*: Ứng dụng (service) @ 2,0.5
db: Database (database) @ 3,0
disk: Ổ đĩa (storage) @ 3,1
you -> p
p -> app
app -> db
app -> disk
caption: Tìm chặng đầu tiên không trả lời. Lỗi nằm ở đó hoặc ngay phía sau nó.
```

**Proxy** là chương trình nhận yêu cầu từ ngoài rồi chuyển cho ứng dụng.

**Bước 1: hỏi từ ngoài.** `curl` gửi một yêu cầu như trình duyệt. `-i` để thấy mã kết quả, `-m 5` để bỏ cuộc sau 5 giây:

```bash
curl -i -m 5 https://example.com/
```

| Bạn thấy | Thường là |
|---|---|
| `Could not resolve host` | Sai tên miền, hoặc tên miền chưa trỏ về máy |
| `Couldn't connect to server` | Tới được máy, nhưng không chương trình nào nhận |
| Chờ đủ 5 giây rồi báo hết giờ | Máy tắt, kết nối bị chặn, hoặc ứng dụng bị treo |
| Mã `502` | Proxy còn sống, ứng dụng thì không: sang bước 2 |
| Mã `500` | Ứng dụng còn chạy nhưng gặp lỗi: sang bước 3 |

**Bước 2: ứng dụng còn chạy không.** Hỏi systemd:

```bash
systemctl status myapp
```

```text
Active: failed (Result: exit-code) since Fri 2026-12-25 20:14:03
```

`active (running)` là đang chạy. `failed` là đã dừng vì lỗi. Đọc log trước, rồi mới khởi động lại.

**Bước 3: đọc log.** `-u` chọn dịch vụ, `-n 50` lấy 50 dòng mới nhất:

```bash
sudo journalctl -u myapp -n 50
```

```text
Dec 25 20:14:03 web1 node[4182]: Error: ENOSPC: no space left on device, write
```

`No space left on device` nghĩa là ổ đĩa đã đầy.

**Bước 4: tìm thứ làm đầy ổ đĩa.**

```bash
df -h
sudo du -xh --max-depth=1 /var | sort -h
```

`df` cho biết mỗi ổ còn bao nhiêu. `du` tính từng thư mục nặng bao nhiêu, thư mục nặng nhất nằm cuối. Chạy lại `du` với thư mục đó cho tới khi gặp thủ phạm, thường là một file log. Không cần nội dung cũ thì làm rỗng nó rồi bật lại ứng dụng:

```bash
sudo truncate -s 0 /var/log/myapp/app.log
sudo systemctl restart myapp
```

Chạy lại bước 1 để chắc là đã xong. Sau đó đặt giới hạn cho log, xem [Cấu hình và log](/backend/cau-hinh-va-log).

Ứng dụng chạy bằng Docker Compose như bài [Đưa lên máy chủ](/backend/dua-len-may-chu) thì ở bước 2 và 3 dùng `docker compose ps` và `docker compose logs`.

## Khi đã quen

**Khai báo ứng dụng với systemd**, để nó chạy tiếp sau khi bạn đóng SSH:

```ini
# /etc/systemd/system/myapp.service
[Service]
User=myapp
WorkingDirectory=/opt/myapp
EnvironmentFile=/etc/myapp.env
ExecStart=/usr/bin/node dist/server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now myapp
```

Lệnh đầu đọc lại các file khai báo. Lệnh sau bật ứng dụng ngay và mỗi khi máy khởi động. `Restart=on-failure` là tự chạy lại khi dừng vì lỗi.

**Vì sao làm rỗng file log thay vì xóa.** Ứng dụng còn đang mở file thì xóa đi, ổ đĩa vẫn đầy cho tới khi ứng dụng dừng.

**Đánh đổi khi có sự cố:**

| Cách làm | Được | Mất |
|---|---|---|
| Khởi động lại ngay | Có thể chạy lại nhanh | Chưa biết nguyên nhân, dễ hỏng tiếp |
| Đọc log trước | Sửa đúng chỗ | Trang ngừng thêm vài phút |

## Tự kiểm tra

<details>
<summary>1. Terminal và shell khác nhau thế nào?</summary>

Terminal là cửa sổ để gõ và xem kết quả. Shell là chương trình bên trong, đọc dòng lệnh rồi chạy nó.
</details>

<details>
<summary>2. `curl` trả về mã 502. Nên xem proxy hay ứng dụng trước?</summary>

Ứng dụng. Có mã trả về nghĩa là proxy còn sống. Nó báo 502 vì không nhận được câu trả lời đúng từ phía sau.
</details>

<details>
<summary>3. Bạn gõ `export PORT=9000` để đặt một biến môi trường, rồi `systemctl restart myapp`. Ứng dụng có thấy giá trị đó không?</summary>

Không. Giá trị đó chỉ nằm trong shell của bạn. Ứng dụng do systemd bật nên lấy giá trị từ cấu hình của nó.
</details>
