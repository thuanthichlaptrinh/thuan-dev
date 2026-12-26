---
title: "Iterator"
description: "Duyệt lần lượt các phần tử mà không cần biết chúng được lưu trữ ra sao."
hint: "duyệt tuần tự"
group: "behavioral"
order: 15
stage: 2
---

## Vấn đề

API trả danh sách người dùng theo từng trang. Mỗi nơi cần duyệt hết đều phải tự viết vòng lặp: giữ số trang, gọi trang kế, kiểm tra hết chưa. Rất dễ sai ở trang cuối.

## Ý tưởng

Đưa phần "đang ở đâu, còn nữa không, lấy phần tử kế" vào một object riêng. Trong Java, chỉ cần implement `Iterable` là dùng được vòng lặp `for-each`, phần phân trang được giấu đi.

## Các vai

- **Iterator:** `java.util.Iterator`, với `hasNext()` và `next()`.
- **Concrete Iterator:** `PageIterator`, nhớ vị trí hiện tại.
- **Aggregate:** `java.lang.Iterable`.
- **Concrete Aggregate:** `PagedUsers`.

## Ví dụ

```java
// IteratorDemo.java
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;

class IteratorDemo {
    public static void main(String[] args) {
        for (String user : new PagedUsers(new UserApi())) {
            System.out.println(user);
        }
    }
}

class UserApi {
    private static final List<List<String>> PAGES =
            List.of(List.of("An", "Bình"), List.of("Chi"));

    // Trả danh sách rỗng khi đã hết trang
    List<String> fetchPage(int page) {
        System.out.println("  Tải trang " + page);
        return page < PAGES.size() ? PAGES.get(page) : List.of();
    }
}

class PagedUsers implements Iterable<String> {
    private final UserApi api;

    PagedUsers(UserApi api) { this.api = api; }

    @Override
    public Iterator<String> iterator() { return new PageIterator(api); }
}

class PageIterator implements Iterator<String> {
    private final UserApi api;
    private List<String> current = List.of();
    private int index = 0;
    private int nextPage = 0;
    private boolean finished = false;

    PageIterator(UserApi api) { this.api = api; }

    @Override
    public boolean hasNext() {
        if (index < current.size()) return true;
        if (finished) return false;
        current = api.fetchPage(nextPage++); // chỉ tải khi cần
        index = 0;
        finished = current.isEmpty();
        return !finished;
    }

    @Override
    public String next() {
        if (!hasNext()) throw new NoSuchElementException();
        return current.get(index++);
    }
}
```

```text
  Tải trang 0
An
Bình
  Tải trang 1
Chi
  Tải trang 2
```

Hai điều cần giữ đúng khi tự viết iterator:

- `hasNext()` gọi nhiều lần liên tiếp không được làm nhảy phần tử.
- `iterator()` trả về object mới mỗi lần, để hai vòng lặp không ảnh hưởng nhau.

## Khi nào dùng

- Cấu trúc dữ liệu tự viết, hoặc nguồn dữ liệu tải dần: phân trang, file lớn, kết quả truy vấn.
- Cần nhiều cách duyệt trên cùng dữ liệu, ví dụ duyệt cây theo chiều sâu và chiều rộng.

## Khi nào không nên dùng

- Dữ liệu đã nằm trong `List` hay `Set`. Chúng có sẵn iterator.
- Chỉ cần lọc, biến đổi: dùng `Stream`.

## Trong thực tế

- Mọi `Collection` của Java. Vòng lặp `for-each` trên `Iterable` được biên dịch thành lời gọi iterator.
- `Scanner` implement `Iterator<String>`.
- Sửa `ArrayList` trong lúc duyệt bằng `for-each` thường gây `ConcurrentModificationException`. Hãy dùng `Iterator.remove()` hoặc `removeIf()`.

## Bài tập

1. Viết `Range` implement `Iterable<Integer>` để chạy được `for (int i : new Range(1, 5))`.
2. Viết iterator duyệt cây ở bài [Composite](/design-pattern/composite) theo chiều sâu, dùng một `Deque`. Bạn cần thêm method `children()` vào `Folder`; hãy trả về danh sách chỉ đọc để bên ngoài không sửa được cây.
