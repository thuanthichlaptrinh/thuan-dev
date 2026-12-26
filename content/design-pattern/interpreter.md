---
title: "Interpreter"
description: "Biểu diễn mỗi quy tắc của một ngôn ngữ nhỏ bằng một class, rồi ghép chúng thành cây để diễn giải biểu thức."
hint: "diễn giải ngôn ngữ nhỏ"
group: "behavioral"
order: 23
stage: 3
---

## Vấn đề

Bộ phận marketing muốn tự đặt điều kiện khuyến mãi: "tuổi từ 18 trở lên **và** (là VIP **hoặc** đơn từ 500)". Điều kiện đổi hằng tuần. Viết cứng bằng `if` thì mỗi lần đổi đều phải sửa code và triển khai lại.

## Ý tưởng

Xem điều kiện như một ngôn ngữ nhỏ. Mỗi loại biểu thức là một class có method `interpret(context)`. Biểu thức đơn giản là lá, còn `And`, `Or` là nút chứa biểu thức con:

```text
And
├── AtLeast(age, 18)
└── Or
    ├── IsTrue(vip)
    └── AtLeast(total, 500)
```

Cấu trúc cây này chính là Composite. Interpreter thêm vào đó ý nghĩa "tính giá trị biểu thức". Lưu ý: pattern chỉ nói về *cây và cách tính*, không nói về việc phân tích chuỗi văn bản thành cây (parsing).

## Các vai

- **Abstract Expression:** `Expression`.
- **Terminal Expression:** `AtLeast`, `IsTrue`, là các lá.
- **Nonterminal Expression:** `And`, `Or`, chứa biểu thức con.
- **Context:** `Map<String, Integer>`, dữ liệu dùng khi tính.

## Ví dụ

```java
// InterpreterDemo.java
import java.util.Map;

class InterpreterDemo {
    public static void main(String[] args) {
        Expression rule = new And(
                new AtLeast("age", 18),
                new Or(new IsTrue("vip"), new AtLeast("total", 500)));

        System.out.println("Quy tắc: " + rule);
        System.out.println("An: " + rule.interpret(Map.of("age", 20, "vip", 1, "total", 100)));
        System.out.println("Bình: " + rule.interpret(Map.of("age", 25, "vip", 0, "total", 300)));
        System.out.println("Chi: " + rule.interpret(Map.of("age", 16, "vip", 1, "total", 900)));
    }
}

interface Expression {
    boolean interpret(Map<String, Integer> context);
}

record AtLeast(String field, int min) implements Expression {
    public boolean interpret(Map<String, Integer> context) { return context.get(field) >= min; }

    public String toString() { return field + " >= " + min; }
}

record IsTrue(String field) implements Expression {
    public boolean interpret(Map<String, Integer> context) { return context.get(field) == 1; }

    public String toString() { return field; }
}

record And(Expression left, Expression right) implements Expression {
    public boolean interpret(Map<String, Integer> context) {
        return left.interpret(context) && right.interpret(context);
    }

    public String toString() { return "(" + left + " AND " + right + ")"; }
}

record Or(Expression left, Expression right) implements Expression {
    public boolean interpret(Map<String, Integer> context) {
        return left.interpret(context) || right.interpret(context);
    }

    public String toString() { return "(" + left + " OR " + right + ")"; }
}
```

```text
Quy tắc: (age >= 18 AND (vip OR total >= 500))
An: true
Bình: false
Chi: false
```

## Khi nào dùng

- Ngôn ngữ nhỏ, ít quy tắc: điều kiện lọc, công thức, quy tắc khuyến mãi.
- Quy tắc cần ghép lại lúc chạy, ví dụ đọc từ database.

## Khi nào không nên dùng

- Ngữ pháp phức tạp. Số class tăng nhanh và khó bảo trì. Hãy dùng công cụ sinh parser như ANTLR.
- Đã có sẵn công cụ phù hợp, chẳng hạn SpEL hoặc một rule engine.
- Quy tắc hiếm khi đổi. Một câu `if` là đủ.

## Trong thực tế

- **`java.util.regex.Pattern`:** biên dịch chuỗi regex thành cấu trúc bên trong rồi dùng nó để so khớp.
- **Spring Expression Language (SpEL):** biểu thức trong `@PreAuthorize("hasRole('ADMIN')")` được phân tích thành cây rồi tính giá trị.

Trong Java hiện đại, với điều kiện đơn giản, bạn có thể ghép `Predicate` bằng `and()`, `or()`, `negate()` thay cho việc tự viết class. Tự viết class có lợi khi cần in ra, lưu lại hoặc phân tích biểu thức.

## Bài tập

1. Thêm `Not`, rồi viết quy tắc "không phải VIP và tổng từ 1000".
2. Viết Interpreter cho biểu thức số học với `Num`, `Add`, `Multiply`, rồi tính `2 + 3 * 4`.
