---
title: "Prototype"
description: "Tạo object mới bằng cách sao chép một object có sẵn, thay vì dựng lại từ đầu."
hint: "tạo object bằng cách sao chép"
group: "creational"
order: 20
stage: 3
---

## Vấn đề

Bạn có một báo cáo đã cấu hình xong với nhiều mục, và muốn tạo bản mới chỉ khác tiêu đề. Dựng lại từ đầu thì dài và dễ sót.

Tự chép từng trường ở bên ngoài cũng không ổn: có trường bên ngoài không được đọc, và nếu bạn chỉ biết interface thì không biết phải tạo object từ class nào.

## Ý tưởng

Để object tự biết cách sao chép chính nó. Bên ngoài chỉ gọi `copy()`.

Điều quan trọng nhất là phân biệt hai kiểu sao chép:

- **Shallow copy (nông):** chép giá trị các trường. Trường là tham chiếu thì hai bản *dùng chung* object bên trong.
- **Deep copy (sâu):** chép cả các object bên trong. Hai bản độc lập hoàn toàn.

Trường bất biến như chuỗi thì dùng chung vẫn an toàn, không cần chép sâu.

## Các vai

- **Prototype:** `Copyable`, khai báo `copy()`.
- **Concrete Prototype:** `Report`, tự tạo bản sao của mình.
- **Client:** phần chạy chính của ví dụ, tạo bản mới từ bản mẫu.

## Ví dụ

```java
// PrototypeDemo.java
import java.util.ArrayList;
import java.util.List;

class PrototypeDemo {
    public static void main(String[] args) {
        Report template = new Report("Mẫu", new ArrayList<>(List.of("Doanh thu", "Chi phí")));

        Report shallow = template.shallowCopy();
        shallow.sections.add("Lỗi: lan sang bản mẫu");
        System.out.println("Mẫu sau khi sửa bản nông: " + template.sections);

        template.sections.remove(2);

        Report deep = template.copy();
        deep.title = "Tháng 1";
        deep.sections.add("Dự báo");
        System.out.println("Mẫu sau khi sửa bản sâu: " + template.sections);
        System.out.println(deep.title + ": " + deep.sections);
    }
}

interface Copyable<T> {
    T copy();
}

class Report implements Copyable<Report> {
    String title;
    final List<String> sections;

    Report(String title, List<String> sections) {
        this.title = title;
        this.sections = sections;
    }

    // Copy constructor: sao chép sâu danh sách
    Report(Report other) {
        this(other.title, new ArrayList<>(other.sections));
    }

    public Report copy() { return new Report(this); }

    // Chỉ để minh họa lỗi: hai báo cáo dùng chung một danh sách
    Report shallowCopy() { return new Report(title, sections); }
}
```

```text
Mẫu sau khi sửa bản nông: [Doanh thu, Chi phí, Lỗi: lan sang bản mẫu]
Mẫu sau khi sửa bản sâu: [Doanh thu, Chi phí]
Tháng 1: [Doanh thu, Chi phí, Dự báo]
```

```typescript
// prototype-demo.ts
interface Copyable<T> {
  copy(): T;
}

class Report implements Copyable<Report> {
  title: string;
  readonly sections: string[];

  constructor(title: string, sections: string[]) {
    this.title = title;
    this.sections = sections;
  }

  // Sao chép sâu: tạo mảng mới. Chuỗi bất biến nên dùng chung được
  copy(): Report {
    return new Report(this.title, [...this.sections]);
  }

  // Chỉ để minh họa lỗi: hai báo cáo dùng chung một mảng
  shallowCopy(): Report {
    return new Report(this.title, this.sections);
  }
}

const template = new Report('Mẫu', ['Doanh thu', 'Chi phí']);

const shallow = template.shallowCopy();
shallow.sections.push('Lỗi: lan sang bản mẫu');
console.log('Mẫu sau khi sửa bản nông:', template.sections.join(', '));

template.sections.pop();

const deep = template.copy();
deep.title = 'Tháng 1';
deep.sections.push('Dự báo');
console.log('Mẫu sau khi sửa bản sâu:', template.sections.join(', '));
console.log(`${deep.title}: ${deep.sections.join(', ')}`);
```

```text
Mẫu sau khi sửa bản nông: Doanh thu, Chi phí, Lỗi: lan sang bản mẫu
Mẫu sau khi sửa bản sâu: Doanh thu, Chi phí
Tháng 1: Doanh thu, Chi phí, Dự báo
```

```python
# prototype_demo.py
import copy
from dataclasses import dataclass
from typing import Protocol, TypeVar

T = TypeVar("T")


class Copyable(Protocol):
    def copy(self: T) -> T: ...


@dataclass
class Report:
    title: str
    sections: list[str]

    def copy(self) -> "Report":
        return copy.deepcopy(self)

    # Chỉ để minh họa lỗi: hai báo cáo dùng chung một list
    def shallow_copy(self) -> "Report":
        return copy.copy(self)


template = Report("Mẫu", ["Doanh thu", "Chi phí"])

shallow = template.shallow_copy()
shallow.sections.append("Lỗi: lan sang bản mẫu")
print("Mẫu sau khi sửa bản nông:", template.sections)

template.sections.pop()

deep = template.copy()
deep.title = "Tháng 1"
deep.sections.append("Dự báo")
print("Mẫu sau khi sửa bản sâu:", template.sections)
print(deep)
```

```text
Mẫu sau khi sửa bản nông: ['Doanh thu', 'Chi phí', 'Lỗi: lan sang bản mẫu']
Mẫu sau khi sửa bản sâu: ['Doanh thu', 'Chi phí']
Report(title='Tháng 1', sections=['Doanh thu', 'Chi phí', 'Dự báo'])
```

```php
<?php
// prototype-demo.php
declare(strict_types=1);

interface Copyable
{
    public function copy(): static;
}

final class Report implements Copyable
{
    public function __construct(
        public string $title,
        public ArrayObject $sections,
    ) {}

    public function copy(): static
    {
        return clone $this;
    }

    // Chạy trên bản sao, ngay sau khi PHP chép nông các trường
    public function __clone()
    {
        $this->sections = clone $this->sections;
    }

    // Chỉ để minh họa lỗi: hai báo cáo dùng chung một ArrayObject
    public function shallowCopy(): static
    {
        return new static($this->title, $this->sections);
    }

    public function __toString(): string
    {
        return $this->title . ': ' . implode(', ', $this->sections->getArrayCopy());
    }
}

$template = new Report('Mẫu', new ArrayObject(['Doanh thu', 'Chi phí']));

$shallow = $template->shallowCopy();
$shallow->sections->append('Lỗi: lan sang bản mẫu');
echo "Sau khi sửa bản nông, {$template}\n";

$template->sections->offsetUnset(2);

$deep = $template->copy();
$deep->title = 'Tháng 1';
$deep->sections->append('Dự báo');
echo "Sau khi sửa bản sâu, {$template}\n";
echo $deep, "\n";
```

```text
Sau khi sửa bản nông, Mẫu: Doanh thu, Chi phí, Lỗi: lan sang bản mẫu
Sau khi sửa bản sâu, Mẫu: Doanh thu, Chi phí
Tháng 1: Doanh thu, Chi phí, Dự báo
```

:::python

Trong Python, bên gọi thường dùng thẳng `copy.deepcopy(template)` mà không cần khai báo `Copyable`. Viết method `copy()` riêng có ích khi một số trường không nên chép, chẳng hạn kết nối hoặc cache.

:::

:::php

Ví dụ dùng `ArrayObject` để thấy lỗi dùng chung, vì trong PHP chỉ object mới bị như vậy. Mảng được gán và truyền theo giá trị, nên nếu `$sections` là `array` chứa chuỗi thì `clone` là đủ, không cần viết `__clone()`.

:::

## Cách sao chép có sẵn và hạn chế

:::java

Java có sẵn `Object.clone()`, nhưng *Effective Java* khuyên nên hạn chế:

- `Cloneable` không khai báo method nào. Quên implement nó thì `super.clone()` ném `CloneNotSupportedException` lúc chạy.
- Mặc định chỉ sao chép nông.
- Tạo object mà không gọi constructor, nên bỏ qua bước kiểm tra trong đó.
- Khó dùng với trường `final` cần chép sâu.

Copy constructor hoặc method `copy()` rõ ràng hơn. Ngoại lệ hợp lý là mảng: `array.clone()` dùng tốt, nhưng cũng chỉ sao chép nông.

:::

:::typescript

- **`{ ...object }` và `[...array]`:** chỉ sao chép nông. Dùng `{ ...object }` với instance của class thì bản sao còn mất cả method, vì method nằm ở prototype.
- **`structuredClone(value)`:** sao chép sâu, hiểu được `Map`, `Set`, `Date` và tham chiếu vòng. Nhưng instance của class sẽ thành object thường, và gặp hàm thì ném lỗi.
- **`JSON.parse(JSON.stringify(value))`:** nên tránh. `Date` thành chuỗi, trường `undefined` biến mất.

Vì vậy dữ liệu thuần thì dùng `structuredClone()`, còn class thì tự viết `copy()`.

:::

:::python

- **`copy.copy()`, `list.copy()`, `dict.copy()` và `items[:]`:** chỉ sao chép nông.
- **`copy.deepcopy()`:** sao chép sâu, xử lý được cả tham chiếu vòng. Nó chép *mọi thứ* chạm tới được, nên có thể chậm hoặc chép nhiều hơn bạn muốn. Gặp file đang mở hay lock thì ném `TypeError`.
- **`dataclasses.replace(report, title="Tháng 1")`:** tiện khi chỉ đổi vài trường, nhưng những trường còn lại vẫn dùng chung.

Mặc định, `copy` và `deepcopy` không gọi `__init__`. Class cần cách chép riêng thì viết `__copy__()` hoặc `__deepcopy__()`.

:::

:::php

PHP hỗ trợ sẵn pattern này bằng từ khóa `clone`, và đây là cách nên dùng. Cần nhớ:

- `clone` chỉ sao chép nông: trường là object thì hai bản vẫn dùng chung. Muốn chép sâu thì tự `clone` từng trường trong `__clone()`.
- `clone` không gọi constructor, nên bỏ qua bước kiểm tra trong đó.
- Mảng chứa object cũng cần chép từng phần tử: mảng được chép, còn các object bên trong thì không.
- Gán lại trường `readonly` bên trong `__clone()` chỉ được phép từ PHP 8.3.

:::

## Khi nào dùng

- Khởi tạo tốn kém, ví dụ phải đọc file hay tính toán lâu, còn sao chép thì rẻ.
- Có nhiều cấu hình mẫu và cần các biến thể khác nhau chút ít.
- Cần sao chép mà chỉ biết interface, không biết class cụ thể.

## Khi nào không nên dùng

- Object bất biến. Dùng chung luôn, không cần chép.
- Object đơn giản, tạo mới là đủ.
- Object giữ tài nguyên như file, kết nối, hoặc nối chằng chịt với nhiều object khác. Sao chép đúng rất khó.

## Trong thực tế

:::java

- **Copy constructor của collection:** `new ArrayList<>(other)` chép danh sách, nhưng các phần tử vẫn dùng chung.
- **`Object.clone()`:** cách hỗ trợ Prototype có sẵn của Java, với các hạn chế ở trên.
- **Đừng nhầm với scope `prototype` của Spring.** Scope này nghĩa là mỗi lần xin bean, container *tạo mới* một instance. Nó không sao chép từ object mẫu nào.

:::

:::typescript

- **`node.cloneNode(deep)` của DOM:** chép một phần tử HTML. Truyền `true` thì chép cả các phần tử con.
- **`request.clone()` và `response.clone()` của Fetch API:** tạo bản sao để đọc nội dung hai lần, vì mỗi body chỉ đọc được một lần.
- **Đừng nhầm với prototype của JavaScript.** `Object.create(proto)` tạo object *liên kết* tới `proto` để tìm thuộc tính còn thiếu, không chép gì từ nó.

:::

:::python

- **Module `copy`:** cách hỗ trợ Prototype có sẵn, class có thể tùy biến qua `__copy__()` và `__deepcopy__()`.
- **Django:** muốn nhân bản một dòng dữ liệu, bạn lấy object ra, đặt `pk = None` và `_state.adding = True`, rồi gọi `save()`.

:::

:::php

- **`replicate()` của Eloquent (Laravel):** tạo bản sao của một model mà chưa lưu vào database, bỏ qua khóa chính.
- **`clone $query`:** dùng một câu truy vấn gốc làm mẫu, rồi thêm điều kiện khác nhau vào từng bản sao.
- **`clone $date`:** `DateTime` sửa được, nên thường phải sao chép trước khi gọi `modify()`. Dùng `DateTimeImmutable` thì không cần nữa.

:::

## Bài tập

1. Đổi `sections` từ danh sách chuỗi sang danh sách `Section`, với `Section` có trường sửa được. Kiểm tra `copy()` còn sao chép sâu không, và sửa lại nếu cần.
2. Viết `ReportRegistry` lưu các bản mẫu theo tên, và `create(name)` trả về một bản sao.
