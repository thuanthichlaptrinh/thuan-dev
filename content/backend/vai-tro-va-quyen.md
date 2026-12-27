---
title: "Vai trò và quyền"
seoTitle: "RBAC là gì? Vai trò, quyền, bảng roles permissions và ABAC"
description: "Vai trò và quyền là gì, RBAC hoạt động ra sao, lưu vào bảng nào, và vì sao vẫn cần kiểm tra quyền sở hữu."
hint: "ai được làm việc gì"
group: "application"
order: 34
stage: 2
---

## Khái niệm

**Phân quyền** là việc quyết định một người đã đăng nhập được làm những gì trong hệ thống. Nó khác với **đăng nhập**, là việc xác định người đó là ai.

Hai khái niệm chính của phân quyền:

- **Quyền** (permission) là một việc cụ thể được phép làm, như "xóa bình luận".
- **Vai trò** (role) là một nhóm quyền có tên, như "người kiểm duyệt".

Quyền được gom vào vai trò, rồi vai trò được giao cho người dùng. Cách này tên là **RBAC** (*role-based access control*), nghĩa là phân quyền theo vai trò. Nhờ nó, khi có nhân viên mới, bạn giao một vai trò thay vì chọn từng quyền.

## Các thành phần

```flow
u: Người dùng (client) @ 0,0 | Lan
r*: Vai trò (service) @ 1,0 | kiểm duyệt
p: Quyền (service) @ 2,0 | xóa bình luận
u -> r: được giao
r -> p: gồm
caption: Người dùng không nối thẳng tới quyền. Đổi quyền của cả nhóm chỉ cần sửa vai trò ở giữa.
```

Một người có thể có nhiều vai trò, khi đó các quyền được cộng lại. Một quyền cũng có thể nằm trong nhiều vai trò.

Ví dụ với một trang blog:

| Vai trò | Gồm các quyền |
|---|---|
| Tác giả | Viết bài, sửa bài của mình |
| Người kiểm duyệt | Xóa bình luận của mọi người |
| Quản trị viên | Mọi quyền trên, và giao vai trò cho người khác |

## Máy chủ kiểm tra thế nào

Mỗi khi có người yêu cầu làm một việc, máy chủ đi qua ba bước:

1. Người này là ai? Lấy từ thông tin đăng nhập.
2. Người này có những vai trò nào, các vai trò đó gồm quyền gì?
3. Trong đó có quyền cần cho việc này không? Có thì làm, không thì từ chối.

Mặc định là **từ chối**: không tìm thấy quyền nghĩa là không được phép.

### Hỏi quyền, không hỏi tên vai trò

Code nên hỏi "có quyền xóa bình luận không", đừng hỏi "có phải người kiểm duyệt không". Sau này nếu tác giả cũng được xóa bình luận, bạn chỉ thêm quyền đó vào vai trò tác giả. Nếu code hỏi tên vai trò, bạn phải tìm và sửa từng chỗ.

## Lưu trong database

RBAC thường dùng bốn bảng, đặt cạnh bảng người dùng `users`:

| Bảng | Giữ gì |
|---|---|
| `roles` | Danh sách vai trò |
| `permissions` | Danh sách quyền |
| `user_roles` | Ai có vai trò nào |
| `role_permissions` | Vai trò nào có quyền nào |

Hai bảng cuối là bảng nối cho quan hệ nhiều - nhiều, xem [Chuẩn hóa dữ liệu](/backend/chuan-hoa).

Mỗi quyền có một tên cố định, thường theo dạng `đối tượng.hành động`, như `post.create`. Có thể thêm phạm vi ở cuối: `.own` là chỉ với dữ liệu của mình, `.any` là với dữ liệu của mọi người.

## Quyền sở hữu

**Quyền sở hữu** là luật "chỉ được làm với dữ liệu của mình". Vai trò không diễn tả được luật này. Minh và Hoa đều là tác giả, có cùng các quyền, nhưng Minh không được sửa bài của Hoa.

Vì vậy với quyền có đuôi `.own`, máy chủ phải hỏi thêm: bài viết này có phải của người đang yêu cầu không? Bỏ quên câu này là lỗi rất hay gặp. Nên đặt bước kiểm tra ở đâu, xem [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen).

## Ví dụ

Lan là người dùng số 1, có vai trò `moderator` (người kiểm duyệt). Câu SQL này hỏi Lan có được xóa bài của mọi người không:

```sql
SELECT EXISTS (
    SELECT 1
    FROM user_roles ur
    JOIN role_permissions rp ON rp.role_id = ur.role_id
    WHERE ur.user_id = 1 AND rp.permission = 'post.delete.any'
) AS duoc_phep;
```

Kết quả `f` (false) nghĩa là không:

```text
 duoc_phep 
-----------
 f
```

Bây giờ cho mọi người kiểm duyệt được xóa bài. Chỉ cần thêm một dòng dữ liệu, code giữ nguyên. Chạy lại câu trên sẽ được `t` (true):

```sql
INSERT INTO role_permissions (role_id, permission)
SELECT id, 'post.delete.any' FROM roles WHERE name = 'moderator';
```

Quyền sở hữu thì đưa thẳng vào câu lệnh sửa. Minh là người dùng số 2, còn bài số 2 là của Hoa, nên không dòng nào bị đổi:

```sql
UPDATE posts SET title = 'Tiêu đề mới'
WHERE id = 2 AND author_id = 2;
```

## Khi nào dùng

- **Nên dùng** bảng vai trò và quyền khi có từ ba loại người dùng trở lên, hoặc khi việc phân công hay thay đổi.
- **Chưa cần** khi chỉ có người dùng thường và một quản trị viên. Một cột `role` trong bảng `users` là đủ. Hãy gom việc kiểm tra vào một hàm, để sau này chỉ sửa một chỗ.
- **Quyền sở hữu** thì cần ngay từ đầu, dù bạn chọn cách nào.

## Khi đã quen

**Đánh đổi**

| Cách | Được | Mất |
|---|---|---|
| Một cột `role` | Đơn giản | Thêm vai trò là phải sửa code |
| Bảng vai trò và quyền | Đổi phân công không cần sửa code | Thêm bốn bảng, cần trang quản lý |

**ABAC** (*attribute-based access control*) là phân quyền theo thuộc tính của người, của dữ liệu và của thời điểm. Ví dụ: chỉ được sửa bài trong 24 giờ sau khi đăng. Dùng nó khi luật có điều kiện mà tên vai trò không diễn tả được. Hai cách dùng chung được: kiểm tra quyền trước, rồi tới điều kiện.

**Quản trị viên** cần thêm luật. Không ai được tự sửa vai trò của mình, hay trao quyền mà mình không có. Các thao tác quan trọng cần **nhật ký thao tác** (audit log): bảng ghi ai làm gì, với cái gì, lúc nào. Ứng dụng chỉ nên được đọc và thêm vào bảng này, không được sửa hay xóa.

**Đổi quyền có hiệu lực khi nào** tùy vào nơi máy chủ đọc quyền:

| Quyền đọc từ | Có hiệu lực |
|---|---|
| Database, ở mỗi lần gọi | Từ lần gọi kế tiếp |
| [Cache](/system-design/cache), tức bản chép tạm để đọc nhanh, hạn 60 giây | Chậm nhất khoảng 60 giây |
| [JWT](/backend/jwt-va-oauth2), tức thẻ đăng nhập có ghi sẵn quyền và hạn dùng | Khi JWT hết hạn |

Hãy bắt đầu bằng cách đầu tiên.

## Tự kiểm tra

<details>
<summary>1. Vai trò khác quyền ở điểm nào?</summary>

Quyền là một việc cụ thể, như xóa bình luận. Vai trò là một nhóm quyền có tên, dùng để giao cho người dùng.
</details>

<details>
<summary>2. Hoa có quyền sửa bài của mình và gửi yêu cầu sửa bài của Minh. Kiểm tra quyền xong đã đủ chưa?</summary>

Chưa. Còn phải kiểm tra bài đó có phải của Hoa không. Mã của Hoa lấy từ thông tin đăng nhập, không lấy từ dữ liệu gửi lên.
</details>

<details>
<summary>3. Vì sao code nên hỏi quyền thay vì hỏi tên vai trò?</summary>

Khi vai trò khác cũng được làm việc đó, bạn chỉ thêm một dòng dữ liệu. Hỏi tên vai trò thì phải sửa code ở mọi chỗ.
</details>
