# Giao diện

## Màu

Mọi màu khai báo ở `src/app/globals.css`: bản sáng trong `:root`, bản tối trong `[data-theme='dark']`. Sửa ở đó thì cả trang đổi theo. Trong component, dùng class Tailwind tương ứng, không viết mã màu trực tiếp.

| Class | Dùng cho | Sáng | Tối |
|---|---|---|---|
| `bg-bg` | Nền trang | `#fdfdfc` | `#181817` |
| `bg-header` | Header | `#ffffff` | `#121212` |
| `bg-surface` | Thẻ, bảng nổi, ô nhập | `#ffffff` | `#1f1f1e` |
| `bg-sunken` | Mục đang chọn hoặc rê chuột, code trong câu | `#f2f2ef` | `#272726` |
| `text-ink` | Chữ chính | `#1b1b18` | `#ededec` |
| `text-muted` | Chữ phụ | `#62615c` | `#b3b1ac` |
| `border-line` | Đường viền | `#e3e3e0` | `#2e2e2c` |
| `text-accent` | Màu chủ đạo cho chữ: link, mục đang đọc | `#c8381e` | `#f4664b` |
| `bg-accent-soft` | Nền của chữ khớp khi tìm kiếm | `#fbe6e1` | `#34201b` |
| `border-brand` | Màu chủ đạo cho vạch, viền, tên trang | `#e1462a` | `#e1462a` |
| `bg-brand-fill` | Nền nút chính, chữ trắng | `#d03c21` | `#d03c21` |

### Màu code

Khối code dùng theme VS Code **Karito Dracula Author**, file ở `src/assets/themes/karito-dracula-author.json`. Extension có bản mới thì chép đè file theme vào đó rồi build lại.

Theme chỉ có bản tối nên khối code giữ nền tối ở cả hai giao diện. Màu của khung, nút và danh sách ngôn ngữ nằm ở `.code-block` trong `src/styles/prose.css`.

Màu chủ đạo có ba sắc độ vì `#e1462a` chưa đủ tương phản để làm chữ nhỏ.

### Màu theo nhóm

Chỉ dùng cho hình, sơ đồ và các dấu phân loại, không dùng cho nút hay link.

| Nhóm | Màu |
|---|---|
| `creational`, `scaling` | Vàng đất |
| `structural`, `data` | Xanh dương |
| `behavioral`, `reliability` | Đỏ hồng |
| `guide`, `foundation` | Xanh lục |
| `case` | Tím |

Đặt `data-group="structural"` lên một phần tử, mọi thứ bên trong dùng được ba sắc độ:

- `bg-g`: màu chính.
- `text-g-deep`: chữ và nét đậm.
- `bg-g-soft`: nền nhạt.

## Font

Khai báo ở `src/app/layout.tsx`. Các font tải từ đây đều có bộ chữ tiếng Việt; đổi font khác thì kiểm tra điều này trước.

| Font | Dùng cho |
|---|---|
| Bricolage Grotesque | Tiêu đề và tên trang (`font-display`) |
| Be Vietnam Pro | Nội dung |
| SF Mono | Code (`font-mono`), nếu máy người xem có sẵn |
| JetBrains Mono | Code trên các máy còn lại, và chữ trong sơ đồ |

Apple không cho phát hành SF Mono trên web, nên trang chỉ gọi tên font (`--code-font` trong `globals.css`). Đừng thêm file SF Mono vào repo.

Code đã tắt tính năng nối ký tự của font, để người học thấy đúng `==` và `->` cần gõ.

## Tailwind và CSS thường

Dự án dùng Tailwind 4, cấu hình nằm trong khối `@theme` của `globals.css`, không có `tailwind.config.js`. Chỉ các phần sau viết CSS thường:

- `src/styles/prose.css`: nội dung bài viết, vì HTML sinh ra từ Markdown.
- `src/styles/diagram.css`: sơ đồ class.
- `src/styles/city.css`: mô hình khối của các bài.
- `src/styles/belt.css`: dải logo chạy ở trang chủ.

## Trang chủ

Ráp trong `src/app/page.tsx`, các phần ở `src/components/home/`. Giữ trang gọn và yên: chỉ dải logo là chuyển động.

1. **Ô tìm** (`HomeSearch.tsx`): tìm trong bảng vấn đề của mọi chủ đề và tên các bài. Dữ liệu ở `search-entries.ts`, cách xếp kết quả ở `src/lib/find.ts`. Neo `#tim-bai` để menu dẫn tới.
2. **Lộ trình học**: mỗi chủ đề một thẻ, chữ lấy từ `home` trong `src/lib/topic-config.ts`.
3. **Công nghệ** (`LogoBelt.tsx`, `src/styles/belt.css`): logo các công nghệ đã có bài, chạy ngang trong khung trang. Dừng khi rê chuột vào, khi đi bằng phím Tab, khi ra khỏi màn hình và khi bấm **Dừng**. Nút này dùng chung thiết lập với nút Dừng của các sơ đồ trong bài.
4. **Sắp mở**: các chủ đề và công nghệ chưa có `href` trong `src/lib/topics.ts`.
5. **Người viết** (`Author.tsx`).

## Menu chủ đề

Danh sách chủ đề và nhóm nằm ở `src/lib/topics.ts`. Ba nơi dùng chung danh sách này:

- **Header:** `TopicPanel.tsx`, cột trái chọn nhóm. Cột phải chia hai phần: **Công nghệ** (`techs`, thẻ nhỏ `TechCard.tsx`) ở trên, **Lộ trình học** (`topics`, thẻ lớn `TopicCard.tsx`) ở dưới. Mục "Đang có" gom mọi thứ đã có bài.
- **Menu điện thoại:** `MobileNav.tsx`, dùng cùng thẻ `TopicCard.tsx` nhưng hiện câu mô tả thay cho link nhanh.
- **Trang chủ:** xem [Trang chủ](#trang-chủ).

Công nghệ không có thư mục bài riêng, `href` trỏ tới bài có sẵn, ví dụ Redis mở `/co-so-du-lieu/redis`. Chưa có bài thì bỏ `href`, thẻ tự ghi "Sắp mở".

Hai link nhanh trên thẻ lộ trình trỏ tới `lo-trinh` và `on-tap`, nên chủ đề đã mở phải có hai bài này.

Biểu tượng:

- `public/tech/`: logo công nghệ, lấy từ [Devicon](https://devicon.dev) (giấy phép MIT), riêng `hugging-face` và `linux` lấy từ [SVG Logos](https://github.com/gilbarbara/logos) (CC0). `neo4j` và `rust` đã đổi phần màu đen để thấy được trên nền tối. Tên và logo thuộc về chủ của từng công nghệ.
- `public/topics/`: biểu tượng lộ trình, lấy từ [Fluent UI System Color Icons](https://github.com/microsoft/fluentui-system-icons) và [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) của Microsoft (giấy phép MIT). `backend` và `frontend` tự vẽ.

## Khóa học, Blog và các phần khác

Khai báo ở `src/lib/sections.ts`, hiện cạnh nút Chủ đề và cuối menu điện thoại. Phần chưa có `href` hiện chữ mờ kèm nhãn "Sắp mở" và không bấm được. Làm xong trang thì thêm `href`, nhãn tự mất. Màn hình dưới 1280px chỉ đủ chỗ cho hai mục đầu.

## Danh sách bài bên trái

Code ở `src/components/layout/LessonNav.tsx`, dùng chung cho máy tính và menu điện thoại. Mỗi giai đoạn đóng mở được.

- Giai đoạn chứa bài đang đọc tự mở.
- Chuyển bài chỉ mở thêm, không tự đóng giai đoạn khác, để danh sách không xê dịch dưới con trỏ.
- Giai đoạn đang đóng vẫn có link trong HTML, Google vẫn đọc được.

## Chuyển động trong sơ đồ

Sơ đồ `flow` và `sequence` có chấm chạy lặp lại theo mũi tên. Code ở `src/components/diagram/DiagramMotion.tsx`.

- Chỉ chạy khi sơ đồ đang hiện trên màn hình.
- Nút **Dừng** áp dụng cho mọi sơ đồ và được nhớ trong `localStorage` (khóa `motion`).
- Máy bật chế độ giảm chuyển động thì sơ đồ đứng yên.
- Chấm là phần tử HTML nằm trên sơ đồ, chỉ đổi `transform` và `opacity`. Đừng chuyển sang làm chuyển động ngay trong SVG: đã thử, máy yếu phải vẽ lại cả sơ đồ ở mỗi khung hình.

Sơ đồ class không có chuyển động, vì mũi tên ở đó là quan hệ giữa các class chứ không phải dữ liệu đang đi.

## Mô hình khối

Dùng làm hình của các bài System Design, Backend, Cơ sở dữ liệu, và ảnh chia sẻ. Mỗi bài là một công trình nhỏ ghép từ các khối hộp. Khối trung tính, chỉ phần quan trọng nhất của pattern có màu nhóm. Code nằm ở `src/components/home/city/`:

- `models.ts`, `system-models.ts`, `backend-models.ts`, `database-models.ts`: hình của từng bài, khóa là slug. Mỗi khối ghi `[x, y, z, rộng, sâu, cao]` trên đế 10 × 10, thêm số `1` ở cuối nếu là phần có màu. Trục x đi xuống bên phải, trục y đi xuống bên trái. Các khối không được giao nhau.
- `Scenery.tsx`: khối hộp và khối trụ, mô phỏng cũng dùng.
- `iso.ts`: phép chiếu 3D và thứ tự vẽ.

## Ảnh người viết

Ảnh ở `src/assets/author.webp`, tên và link GitHub ở `AUTHOR` trong `src/lib/site.ts`. Phần hiển thị ở `src/components/home/Author.tsx`.

## Gạch bông

Chỉ Design Pattern có. Dùng ở trang danh mục và đầu mỗi bài. Mỗi pattern có một viên gạch với hoa văn mô phỏng cấu trúc của nó, ví dụ Decorator là các lớp đồng tâm. Hình vẽ nằm ở `src/components/tiles/motifs.tsx`, khóa là slug của bài.

- Khung vẽ 96 × 96.
- Chỉ dùng bốn màu có sẵn: `G` (màu chính), `D` (đậm), `S` (nhạt), `W` (nền thẻ). Nhờ vậy viên gạch tự đổi theo nhóm và theo bản sáng, tối.
- Bài chưa có hoa văn dùng mẫu `FALLBACK`.

## Sơ đồ class

Dữ liệu ở `src/lib/diagrams.ts`, khóa là slug của bài. Ví dụ rút gọn:

```ts
strategy: {
  cols: 3,
  nodes: [
    node('class', 'Checkout', 'Context', 0, 0, { member: 'total()' }),
    node('interface', 'ShippingStrategy', 'Strategy', 1.5, 0, { member: 'fee()' }),
  ],
  edges: [edge('uses', 'Checkout', 'ShippingStrategy', { label: 'gọi fee()' })],
  caption: 'Một câu nói người đọc cần để ý điều gì.',
},
```

- `node(loại, tên, vai, cột, hàng)`: loại là `interface`, `abstract`, `class` hoặc `record`. Cột và hàng có thể là số lẻ như `1.5`.
- `edge(quan hệ, từ, tới)`: quan hệ là `implements`, `extends`, `uses` hoặc `creates`.
- Dùng đúng tên class và method trong phần "Ví dụ" của bài.

Sơ đồ dùng chung cho mọi ngôn ngữ. Với Python, tên method tự đổi sang dạng `place_order`. Ngôn ngữ nào có cấu trúc khác hẳn thì khai báo sơ đồ riêng trong `src/lib/diagram-variants/`, rồi thêm vào `index.ts` ở đó.

Vài sơ đồ cố ý bỏ bớt quan hệ phụ cho dễ đọc, ví dụ Observer, State, Iterator, Abstract Factory, Mediator và Visitor.

## Tên trang

- `src/components/layout/Wordmark.tsx`: chữ `<Thuan/Dev>` trên header.
- `src/lib/site.ts`: tên dùng cho tiêu đề tab, chân trang và mô tả trên Google.
- `src/app/icon.svg`: icon trên tab.

Đổi tên thì sửa cả ba.
