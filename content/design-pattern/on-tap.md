---
title: "Câu hỏi ôn tập"
seoTitle: "Câu hỏi ôn tập design pattern"
description: "Câu hỏi tự kiểm tra về design pattern, chia theo ba giai đoạn học. Trả lời trước, rồi mở lại bài để so."
hint: "tự kiểm tra sau mỗi giai đoạn"
group: "guide"
order: 25
stage: 4
---

Làm sau khi học hết một giai đoạn. Trả lời không nhìn tài liệu, rồi mở lại bài để so.

## Giai đoạn 1

Pattern dùng hằng ngày (1 đến 7)

1. Strategy và Factory Method đều dùng đa hình. Pattern nào thay đổi *cách làm*, pattern nào thay đổi *object được tạo*?
2. Decorator và Adapter đều bọc một object. Cái nào giữ nguyên interface, cái nào đổi interface?
3. Vì sao quên `unsubscribe` trong Observer có thể gây rò rỉ bộ nhớ?

:::java

4. Khi nào bạn chọn `record` thay cho Builder?
5. `new RetrySender(new LoggingSender(sms), 3)` và `new LoggingSender(new RetrySender(sms, 3))` khác nhau thế nào về log?
6. Bean singleton của Spring khác Singleton của GoF ở điểm nào?

:::

:::typescript

4. Khi nào một object tùy chọn làm tham số là đủ, khi nào cần Builder?
5. `new RetrySender(new LoggingSender(sms), 3)` và `new LoggingSender(new RetrySender(sms, 3))` khác nhau thế nào về log?
6. Object `export` từ một module khác Singleton viết bằng class ở điểm nào?

:::

:::python

4. Khi nào `dataclass` với tham số theo tên là đủ, khi nào cần Builder?
5. `RetrySender(LoggingSender(sms), 3)` và `LoggingSender(RetrySender(sms, 3))` khác nhau thế nào về log?
6. Object tạo ở cấp module khác Singleton viết bằng class ở điểm nào?

:::

:::php

4. Khi nào tham số theo tên (named arguments) là đủ, khi nào cần Builder?
5. `new RetrySender(new LoggingSender($sms), 3)` và `new LoggingSender(new RetrySender($sms, 3))` khác nhau thế nào về log?
6. Binding `singleton()` trong container của Laravel khác Singleton của GoF ở điểm nào?

:::

## Giai đoạn 2

Pattern thường gặp (8 đến 16)

1. Template Method và Strategy đều thay được một bước của thuật toán. Khi nào chọn cái nào?
2. State và Strategy có cấu trúc giống nhau. Nhìn vào đâu để biết code đang dùng pattern nào?
3. Decorator và Proxy đều giữ nguyên interface. Một class thêm cache nên gọi là gì, vì sao?

:::java

4. Vì sao `@Transactional` bị bỏ qua khi method được gọi từ một method khác trong cùng class? Khi đó code có thể vẫn chạy trong transaction không?

:::

:::typescript

4. Một class proxy thêm cache cho `ProductService`. Bên trong object thật, một method gọi method khác qua `this`. Lời gọi đó có qua cache không? Nếu dùng đối tượng `Proxy` có sẵn của JavaScript thì sao?

:::

:::python

4. Một class proxy thêm cache cho `ProductService`. Bên trong object thật, một method gọi method khác qua `self`. Lời gọi đó có qua cache không, vì sao?

:::

:::php

4. Một class proxy thêm cache cho `ProductService`. Bên trong object thật, một method gọi method khác qua `$this`. Lời gọi đó có qua cache không, vì sao?

:::

5. Trong Command, vì sao phải xóa redo stack khi chạy một lệnh mới?
6. **Bài tập tổng hợp:** viết menu nhà hàng dạng cây (Composite), duyệt được mọi món bằng một vòng lặp `for` (Iterator), và gọi món có hoàn tác (Command).

## Giai đoạn 3

Pattern ít gặp hơn (17 đến 23)

1. Bridge và Strategy có cấu trúc gần giống nhau. Mục đích khác nhau ở đâu?
2. Khi nào Mediator trở thành god object, và bạn xử lý thế nào?
3. Undo bằng Memento và undo bằng Command: mỗi cách tốn gì và được gì?

:::java

4. `new ArrayList<>(other)` là sao chép nông hay sâu? Khi nào điều đó gây lỗi?
5. Vì sao flyweight phải bất biến? Vì sao so sánh hai `Integer` bằng `==` có lúc đúng, có lúc sai?

:::

:::typescript

4. `{ ...other }` là sao chép nông hay sâu? Khi nào điều đó gây lỗi?
5. Vì sao flyweight phải bất biến? Vì sao dùng mảng `[species, color]` làm khóa của `Map` thì không bao giờ tìm lại được flyweight đã có?

:::

:::python

4. `list(other)` là sao chép nông hay sâu? Khi nào điều đó gây lỗi?
5. Vì sao flyweight phải bất biến? Vì sao so sánh hai số nguyên bằng `is` có lúc đúng, có lúc sai?

:::

:::php

4. `clone $other` là sao chép nông hay sâu? Khi nào điều đó gây lỗi?
5. Vì sao flyweight phải bất biến? Với hai object, `==` và `===` khác nhau thế nào?

:::

6. Bạn có 3 loại node ổn định và mỗi tháng thêm một thao tác mới. Nên dùng method đa hình hay Visitor? Nếu ngược lại thì sao?
