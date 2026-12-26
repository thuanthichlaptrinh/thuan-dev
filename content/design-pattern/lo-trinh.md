---
title: "Lộ trình"
seoTitle: "Lộ trình học 23 design pattern cho người mới"
description: "Thứ tự nên học 23 pattern, chia theo giai đoạn, kèm mốc để biết khi nào nên đi tiếp."
hint: "thứ tự học và mốc từng giai đoạn"
order: 26
stage: 4
group: "guide"
---

## Cần biết trước

Mỗi ví dụ có bản Java, TypeScript, Python và PHP. Chọn ngôn ngữ bạn quen nhất, vì bài học nói về cách tổ chức code chứ không dạy cú pháp.

:::java

- Cú pháp Java cơ bản: class, constructor, collection, exception.
- Lambda và functional interface ở mức đọc hiểu được.
- `record`: cách viết ngắn gọn một class chỉ chứa dữ liệu không đổi.
- Stream cơ bản: `map`, `filter`, `sum`, `forEach`.
- Đa luồng cơ bản: `Thread`, `synchronized`. Chỉ cần khi học tới Singleton.

Chưa cần biết Spring. Các ghi chú về Spring chỉ để bạn nhận ra pattern khi gặp.

:::

:::typescript

- Cú pháp JavaScript cơ bản: class, module, `Map`, `Set`, bắt lỗi bằng `try/catch`.
- Kiểu cơ bản của TypeScript: `interface`, `type`, `readonly`, union.
- Hàm là giá trị: truyền hàm vào hàm khác, trả hàm về.
- Generic ở mức đọc hiểu được, như `Map<string, number>`.
- Trường `#name`: trường riêng của class, bên ngoài không đọc được.

Chưa cần biết React hay NestJS. Các ghi chú về framework chỉ để bạn nhận ra pattern khi gặp.

:::

:::python

- Cú pháp Python cơ bản: class, module, `list`, `dict`, bắt lỗi bằng `try/except`.
- Type hint ở mức đọc hiểu được, như `list[str]`.
- `dataclass`: cách viết ngắn gọn một class chủ yếu chứa dữ liệu.
- `Protocol` và `ABC`: hai cách khai báo interface, có giải thích ở bài [Nền tảng](/design-pattern/nen-tang).
- Hàm là object: truyền hàm vào hàm khác, trả hàm về.

Chưa cần biết Django hay FastAPI. Các ghi chú về framework chỉ để bạn nhận ra pattern khi gặp.

:::

:::php

- Cú pháp PHP hiện đại: khai báo kiểu, class, interface, namespace, exception.
- Khai báo trường ngay trong constructor: `public function __construct(private string $name) {}`.
- `readonly`: trường hoặc class không sửa được sau khi tạo.
- Closure và arrow function `fn () => ...`.

Chưa cần biết Laravel hay Symfony. Các ghi chú về framework chỉ để bạn nhận ra pattern khi gặp.

:::

## Các giai đoạn

Nhịp gợi ý: mỗi buổi một mục. Với 3 buổi mỗi tuần, toàn bộ 30 mục hết khoảng 10 tuần. Giai đoạn 0 và 1 quan trọng nhất, đừng học vội.

### Giai đoạn 0: Nền tảng

Xem [tài liệu](/design-pattern/nen-tang).

- [ ] Design pattern là gì, cách đọc sơ đồ
- [ ] OOP, composition và inheritance
- [ ] SOLID

**Đạt khi:** nhìn một class, bạn chỉ ra được nó vi phạm nguyên tắc nào và vì sao điều đó gây khó khi thay đổi.

### Giai đoạn 1: Pattern dùng hằng ngày

Xem [câu hỏi ôn tập](/design-pattern/on-tap#giai-đoạn-1).

Với mỗi pattern, hãy để ý xem nó tách phần hay thay đổi nào ra khỏi phần ổn định.

- [ ] [1. Strategy](/design-pattern/strategy): thay đổi thuật toán
- [ ] [2. Observer](/design-pattern/observer): báo cho nhiều nơi khi có sự kiện
- [ ] [3. Factory Method](/design-pattern/factory-method): để class con quyết định tạo gì
- [ ] [4. Builder](/design-pattern/builder): tạo object nhiều tham số
- [ ] [5. Decorator](/design-pattern/decorator): bọc thêm tính năng
- [ ] [6. Adapter](/design-pattern/adapter): nối hai interface không khớp
- [ ] [7. Singleton](/design-pattern/singleton): chỉ một instance

**Đạt khi:** tự viết lại được từng pattern mà không nhìn tài liệu, và nêu được một trường hợp không nên dùng nó.

### Giai đoạn 2: Pattern thường gặp

Xem [câu hỏi ôn tập](/design-pattern/on-tap#giai-đoạn-2).

- [ ] [8. Template Method](/design-pattern/template-method): cố định các bước, thay chi tiết
- [ ] [9. State](/design-pattern/state): hành vi đổi theo trạng thái
- [ ] [10. Command](/design-pattern/command): biến hành động thành object
- [ ] [11. Facade](/design-pattern/facade): một cửa vào đơn giản
- [ ] [12. Proxy](/design-pattern/proxy): kiểm soát truy cập
- [ ] [13. Composite](/design-pattern/composite): cấu trúc cây
- [ ] [14. Chain of Responsibility](/design-pattern/chain-of-responsibility): chuỗi xử lý
- [ ] [15. Iterator](/design-pattern/iterator): duyệt tuần tự
- [ ] [16. Abstract Factory](/design-pattern/abstract-factory): tạo cả họ object

**Đạt khi:** phân biệt được Strategy với State, và Decorator với Proxy với Adapter.

### Giai đoạn 3: Pattern ít gặp hơn

Xem [câu hỏi ôn tập](/design-pattern/on-tap#giai-đoạn-3).

- [ ] [17. Bridge](/design-pattern/bridge): tách hai chiều thay đổi
- [ ] [18. Mediator](/design-pattern/mediator): giao tiếp qua trung gian
- [ ] [19. Memento](/design-pattern/memento): lưu và khôi phục trạng thái
- [ ] [20. Prototype](/design-pattern/prototype): tạo object bằng cách sao chép
- [ ] [21. Flyweight](/design-pattern/flyweight): dùng chung dữ liệu để tiết kiệm bộ nhớ
- [ ] [22. Visitor](/design-pattern/visitor): thêm thao tác mới cho một họ class
- [ ] [23. Interpreter](/design-pattern/interpreter): diễn giải ngôn ngữ nhỏ

**Đạt khi:** hiểu ý tưởng và nhận ra được pattern trong code người khác. Không cần thuộc lòng.

### Giai đoạn 4: Tổng hợp

Xem [tài liệu](/design-pattern/tong-hop).

- [ ] Chọn pattern theo vấn đề và phân biệt các cặp dễ nhầm
- [ ] Lạm dụng pattern và cách viết gọn của ngôn ngữ hiện đại
- [ ] Bài tập cuối khóa: hệ thống đặt hàng
- [ ] Câu hỏi phỏng vấn

## Cách học một pattern

1. Đọc phần **Vấn đề**, thử tự nghĩ cách giải quyết trước khi đọc tiếp.
2. Đọc **Ý tưởng** và **Các vai**.
3. Tự gõ lại ví dụ, chạy thử, so với kết quả trong tài liệu.
4. Làm **Bài tập**. Viết bản chưa dùng pattern trước, rồi mới refactor.
5. Tự nói lại bằng một câu: pattern này giúp thay đổi cái gì mà không phải sửa cái gì?

## Chạy ví dụ

Mỗi ví dụ nằm gọn trong một file, tên file ghi ở đầu khối code. Chép vào file đó rồi chạy, không cần cài thêm thư viện:

:::java

```bash
java StrategyDemo.java
```

Cần Java 17 trở lên. Nếu tiếng Việt bị lỗi font trong terminal, thêm `-Dfile.encoding=UTF-8` ngay sau `java`.

:::

:::typescript

```bash
node strategy-demo.ts
```

Cần Node.js 22.18 trở lên. Node chạy thẳng file `.ts` bằng cách bỏ phần kiểu đi, nên không báo lỗi kiểu. Muốn kiểm tra kiểu thì dùng trình soạn thảo như VS Code, hoặc chạy `tsc --noEmit`.

:::

:::python

```bash
python3 strategy_demo.py
```

Cần Python 3.9 trở lên. Trên Windows, lệnh thường là `python` hoặc `py`. Nếu tiếng Việt bị lỗi font trong terminal, thêm `-X utf8` ngay sau tên lệnh.

:::

:::php

```bash
php strategy-demo.php
```

Cần PHP 8.2 trở lên. Vài ví dụ xử lý tiếng Việt cần extension `mbstring`, thường có sẵn.

:::

Khi làm bài tập, bạn có thể để code theo từng pattern, chẳng hạn `exercises/01-strategy/`.

## Đọc thêm

- *Head First Design Patterns* (Freeman, Robson): dễ đọc nhất cho người mới, viết bằng Java.
- [Refactoring.Guru](https://refactoring.guru/design-patterns): tra cứu nhanh, có hình minh họa.
- *Design Patterns* (GoF): sách gốc, nên đọc sau khi đã nắm phần lớn pattern.

:::java

- *Effective Java* (Joshua Bloch): đọc các mục về static factory, builder, singleton và composition.

:::

:::typescript

- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/): đọc phần Narrowing và Classes.
- [Patterns.dev](https://www.patterns.dev/): pattern trong JavaScript và React.

:::

:::python

- *Fluent Python* (Luciano Ramalho): có chương viết lại Strategy và Command bằng hàm.
- [python-patterns.guide](https://python-patterns.guide/) (Brandon Rhodes): pattern nào của GoF còn cần trong Python, pattern nào không.

:::

:::php

- [PHP: The Right Way](https://phptherightway.com/): cách viết PHP hiện đại, có phần về dependency injection.

:::
