# Lộ trình

## Danh mục (`category`)

| Khoá | Gồm |
|---|---|
| `backgrounds` | Nền động, shader, họa tiết |
| `text` | Chữ xuất hiện, chữ đổi, chữ theo con trỏ |
| `buttons` | Nút có hiệu ứng riêng (nút thường dùng Healing UI) |
| `cards` | Card tương tác, bento, xếp chồng |
| `navigation` | Dock, menu, tab có chuyển động |
| `scroll` | Hiệu ứng theo cuộn, marquee |
| `media` | So sánh ảnh, gallery, khung thiết bị |
| `feedback` | Loader, tiến trình, trạng thái |
| `data` | Số chạy, biểu đồ nhỏ, timeline |
| `blocks` | Hero, tính năng, bảng giá, FAQ, footer |

## Giai đoạn

| Giai đoạn | Kết quả | Xong khi |
|---|---|---|
| 1. Khung | Website, registry, CI, 6 component mẫu ở 6 danh mục | Linh duyệt giao diện; copy và CLI chạy thật ở dự án trống |
| 2. Kho đầu | 30 component `stable` | Mỗi danh mục trừ `blocks` có ít nhất 2 |
| 3. Ra mắt | SEO, ảnh chia sẻ, tài liệu, Search Console | Lighthouse trang chủ và trang component từ 90 |
| 4. Mở rộng | Blocks ghép từ component trong kho, skill cho AI, 60 đến 100 component | Theo component được copy nhiều |

Không sang giai đoạn sau khi giai đoạn trước chưa xong.

## 30 component đầu (gợi ý, đổi theo mẫu Linh gửi)

Sáu mục có dấu (*) làm ở giai đoạn 1 vì mỗi mục thử một rủi ro kỹ thuật khác nhau.

- **backgrounds:** Mesh Drift (*, WebGL), Contour Lines, Dot Field, Soft Rays
- **text:** Word Reveal (*, trợ năng chữ), Text Swap, Weight Wave, Highlight Sweep
- **buttons:** Magnetic Button, Hold to Confirm, Copy Morph
- **cards:** Tilt Card (*, con trỏ và cảm ứng), Stack Deck, Bento Grid, Peel Card
- **navigation:** Dock (*, bàn phím), Sliding Tabs, Expanding Menu
- **scroll:** Marquee (*, vòng lặp liền mạch), Sticky Steps, Progress Path
- **media:** Compare Slider, Orbit Gallery, Device Frame
- **feedback:** Shape Loader, Step Progress, Success Burst
- **data:** Number Roll (*, định dạng số theo ngôn ngữ), Mini Bars, Activity Timeline
