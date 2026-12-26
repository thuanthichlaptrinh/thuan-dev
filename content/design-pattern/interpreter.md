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
- **Context:** bảng tên và giá trị, là dữ liệu dùng khi tính.

:::php

Trong PHP, `and` và `or` là từ khóa nên không đặt làm tên class được. Ví dụ dưới đây dùng `AndExpression` và `OrExpression`.

:::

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

```typescript
// interpreter-demo.ts
type Context = Readonly<Record<string, number>>;

interface Expression {
  interpret(context: Context): boolean;
  toString(): string;
}

class AtLeast implements Expression {
  readonly field: string;
  readonly min: number;

  constructor(field: string, min: number) {
    this.field = field;
    this.min = min;
  }

  interpret(context: Context): boolean {
    return context[this.field] >= this.min;
  }

  toString(): string {
    return `${this.field} >= ${this.min}`;
  }
}

class IsTrue implements Expression {
  readonly field: string;

  constructor(field: string) {
    this.field = field;
  }

  interpret(context: Context): boolean {
    return context[this.field] === 1;
  }

  toString(): string {
    return this.field;
  }
}

class And implements Expression {
  readonly left: Expression;
  readonly right: Expression;

  constructor(left: Expression, right: Expression) {
    this.left = left;
    this.right = right;
  }

  interpret(context: Context): boolean {
    return this.left.interpret(context) && this.right.interpret(context);
  }

  toString(): string {
    return `(${this.left} AND ${this.right})`;
  }
}

class Or implements Expression {
  readonly left: Expression;
  readonly right: Expression;

  constructor(left: Expression, right: Expression) {
    this.left = left;
    this.right = right;
  }

  interpret(context: Context): boolean {
    return this.left.interpret(context) || this.right.interpret(context);
  }

  toString(): string {
    return `(${this.left} OR ${this.right})`;
  }
}

const rule = new And(
  new AtLeast('age', 18),
  new Or(new IsTrue('vip'), new AtLeast('total', 500)),
);

console.log(`Quy tắc: ${rule}`);
console.log('An:', rule.interpret({ age: 20, vip: 1, total: 100 }));
console.log('Bình:', rule.interpret({ age: 25, vip: 0, total: 300 }));
console.log('Chi:', rule.interpret({ age: 16, vip: 1, total: 900 }));
```

```text
Quy tắc: (age >= 18 AND (vip OR total >= 500))
An: true
Bình: false
Chi: false
```

```python
# interpreter_demo.py
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Protocol

Context = Mapping[str, int]


class Expression(Protocol):
    def interpret(self, context: Context) -> bool: ...


@dataclass(frozen=True)
class AtLeast:
    field: str
    min: int

    def interpret(self, context: Context) -> bool:
        return context[self.field] >= self.min

    def __str__(self) -> str:
        return f"{self.field} >= {self.min}"


@dataclass(frozen=True)
class IsTrue:
    field: str

    def interpret(self, context: Context) -> bool:
        return context[self.field] == 1

    def __str__(self) -> str:
        return self.field


@dataclass(frozen=True)
class And:
    left: Expression
    right: Expression

    def interpret(self, context: Context) -> bool:
        return self.left.interpret(context) and self.right.interpret(context)

    def __str__(self) -> str:
        return f"({self.left} AND {self.right})"


@dataclass(frozen=True)
class Or:
    left: Expression
    right: Expression

    def interpret(self, context: Context) -> bool:
        return self.left.interpret(context) or self.right.interpret(context)

    def __str__(self) -> str:
        return f"({self.left} OR {self.right})"


rule = And(AtLeast("age", 18), Or(IsTrue("vip"), AtLeast("total", 500)))

print("Quy tắc:", rule)
print("An:", rule.interpret({"age": 20, "vip": 1, "total": 100}))
print("Bình:", rule.interpret({"age": 25, "vip": 0, "total": 300}))
print("Chi:", rule.interpret({"age": 16, "vip": 1, "total": 900}))
```

```text
Quy tắc: (age >= 18 AND (vip OR total >= 500))
An: True
Bình: False
Chi: False
```

```php
<?php
// interpreter-demo.php
declare(strict_types=1);

interface Expression extends Stringable
{
    /** @param array<string, int> $context */
    public function interpret(array $context): bool;
}

final readonly class AtLeast implements Expression
{
    public function __construct(
        private string $field,
        private int $min,
    ) {}

    public function interpret(array $context): bool
    {
        return $context[$this->field] >= $this->min;
    }

    public function __toString(): string
    {
        return "{$this->field} >= {$this->min}";
    }
}

final readonly class IsTrue implements Expression
{
    public function __construct(private string $field) {}

    public function interpret(array $context): bool
    {
        return $context[$this->field] === 1;
    }

    public function __toString(): string
    {
        return $this->field;
    }
}

final readonly class AndExpression implements Expression
{
    public function __construct(
        private Expression $left,
        private Expression $right,
    ) {}

    public function interpret(array $context): bool
    {
        return $this->left->interpret($context) && $this->right->interpret($context);
    }

    public function __toString(): string
    {
        return "({$this->left} AND {$this->right})";
    }
}

final readonly class OrExpression implements Expression
{
    public function __construct(
        private Expression $left,
        private Expression $right,
    ) {}

    public function interpret(array $context): bool
    {
        return $this->left->interpret($context) || $this->right->interpret($context);
    }

    public function __toString(): string
    {
        return "({$this->left} OR {$this->right})";
    }
}

$rule = new AndExpression(
    new AtLeast('age', 18),
    new OrExpression(new IsTrue('vip'), new AtLeast('total', 500)),
);

$show = fn (bool $value): string => $value ? 'true' : 'false';

echo "Quy tắc: {$rule}\n";
echo 'An: ', $show($rule->interpret(['age' => 20, 'vip' => 1, 'total' => 100])), "\n";
echo 'Bình: ', $show($rule->interpret(['age' => 25, 'vip' => 0, 'total' => 300])), "\n";
echo 'Chi: ', $show($rule->interpret(['age' => 16, 'vip' => 1, 'total' => 900])), "\n";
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
- Đã có sẵn công cụ phù hợp, chẳng hạn một rule engine hoặc thư viện tính biểu thức.
- Quy tắc hiếm khi đổi. Một câu `if` là đủ.

## Trong thực tế

:::java

- **`java.util.regex.Pattern`:** biên dịch chuỗi regex thành cấu trúc bên trong rồi dùng nó để so khớp.
- **Spring Expression Language (SpEL):** biểu thức trong `@PreAuthorize("hasRole('ADMIN')")` được phân tích thành cây rồi tính giá trị.

Trong Java hiện đại, với điều kiện đơn giản, bạn có thể ghép `Predicate` bằng `and()`, `or()`, `negate()` thay cho việc tự viết class. Tự viết class có lợi khi cần in ra, lưu lại hoặc phân tích biểu thức.

:::

:::typescript

- **`RegExp`:** engine biên dịch chuỗi regex thành cấu trúc bên trong rồi dùng nó để so khớp.
- **Truy vấn của MongoDB:** `{ $and: [{ age: { $gte: 18 } }, { $or: [...] }] }` là một cây biểu thức viết bằng object, database đọc cây đó để lọc dữ liệu.

Với điều kiện đơn giản, bạn có thể ghép hàm thay cho class:

```typescript
type Rule = (context: Context) => boolean;

const atLeast = (field: string, min: number): Rule => (context) => context[field] >= min;
const and = (...rules: Rule[]): Rule => (context) => rules.every((rule) => rule(context));
const or = (...rules: Rule[]): Rule => (context) => rules.some((rule) => rule(context));
```

Tự viết class, hoặc object như của MongoDB, có lợi khi cần in ra, lưu lại hoặc phân tích biểu thức. Hàm thì không lưu vào database được.

:::

:::python

- **`re.compile()`:** biên dịch chuỗi regex thành cấu trúc bên trong rồi dùng nó để so khớp.
- **`Q` của Django:** `Q(age__gte=18) & (Q(vip=True) | Q(total__gte=500))` tạo ra một cây điều kiện, Django dịch cây đó thành SQL.

Class của bạn cũng viết được `a & b` như Django bằng cách thêm `__and__()` và `__or__()` trả về `And`, `Or`.

Với điều kiện đơn giản, bạn có thể ghép hàm thay cho class:

```python
from typing import Callable

Rule = Callable[[Context], bool]


def at_least(field: str, minimum: int) -> Rule:
    return lambda context: context[field] >= minimum


def all_of(*rules: Rule) -> Rule:
    return lambda context: all(rule(context) for rule in rules)
```

Tự viết class có lợi khi cần in ra, lưu lại hoặc phân tích biểu thức.

:::

:::php

- **`preg_match()`:** thư viện PCRE biên dịch chuỗi regex thành cấu trúc bên trong rồi dùng nó để so khớp.
- **Symfony ExpressionLanguage:** phân tích chuỗi như `user.age >= 18 and user.vip` thành cây rồi tính giá trị. Component này hợp với đúng bài toán khuyến mãi ở trên.

Với điều kiện đơn giản, bạn có thể ghép closure thay cho class:

```php
<?php
$atLeast = fn (string $field, int $min): Closure
    => fn (array $context): bool => $context[$field] >= $min;

$and = fn (Closure $a, Closure $b): Closure
    => fn (array $context): bool => $a($context) && $b($context);
```

Tự viết class có lợi khi cần in ra, lưu lại hoặc phân tích biểu thức.

:::

## Bài tập

1. Thêm `Not`, rồi viết quy tắc "không phải VIP và tổng từ 1000".
2. Viết Interpreter cho biểu thức số học với `Num`, `Add`, `Multiply`, rồi tính `2 + 3 * 4`.
