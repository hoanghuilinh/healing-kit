# Lộ trình

Kho làm **mọi loại component**: từ ô nhập liệu tới hiệu ứng nền, từ mảnh nhỏ tới cả trang. Danh sách dưới là điểm xuất phát. Claude được đổi, bỏ, thêm khi có ý hay hơn, ghi lý do ngắn trong PR.

## Giai đoạn

| Giai đoạn | Kết quả | Xong khi |
|---|---|---|
| 1. Khung | Website, registry, CI, 8 component mẫu (*) | Đạt `docs/chuan-ux.md`; copy code và CLI chạy thật ở dự án trống |
| 2. Kho đầu | 40 component `stable`, đủ 14 danh mục | Mỗi danh mục có ít nhất 2 |
| 3. Ra mắt | SEO, ảnh chia sẻ, tài liệu, trang license | Lighthouse trang chủ và trang component từ 90; Linh nối Vercel |
| 4. Mở rộng | 100 component, block và trang mẫu, skill cho AI | Theo component được copy nhiều |

Làm liền các giai đoạn, không dừng chờ Linh giữa chừng. Chỉ thiếu Vercel thì ghi vào "Chờ Linh" rồi làm việc khác.

## Danh mục và 100 ý tưởng đầu

Tên là tên tạm, Claude đặt lại nếu có tên rõ hơn. (*) làm ở giai đoạn 1, mỗi mục thử một rủi ro khác nhau.

| Khoá | Ý tưởng |
|---|---|
| `backgrounds` | Mesh Drift (*, WebGL), Contour Lines, Dot Field, Soft Rays, Grain Gradient, Dither Sky, Grid Pulse, Ink Flow |
| `text` | Word Reveal (*, trợ năng chữ), Text Swap, Weight Wave, Highlight Sweep, Scramble Decode, Outline Fill, Text on Path, Typing Line |
| `buttons` | Hold to Confirm (*, bàn phím và cảm ứng), Magnetic Button, Copy Morph, Split Action, Progress Button, Border Glow, Icon Expand |
| `cards` | Tilt Card (*, con trỏ và cảm ứng), Stack Deck, Bento Grid, Peel Card, Spotlight Card, Flip Card, Ticket Card, Profile Hover |
| `forms` | Command Search, OTP Input, Password Strength, Tag Input, File Drop, Range Dial, Color Picker, Date Range, Multi-step Form, Mention Box |
| `navigation` | Dock (*, bàn phím), Sliding Tabs, Expanding Menu, Mega Menu, Table of Contents, Floating Toolbar, Breadcrumb Collapse |
| `overlays` | Morph Dialog (*, focus và lớp nổi), Bottom Sheet, Toast Stack, Hover Preview, Product Tour, Context Ring |
| `scroll` | Marquee (*, vòng lặp liền mạch), Sticky Steps, Progress Path, Parallax Layers, Reveal Mask, Horizontal Story |
| `media` | Compare Slider, Orbit Gallery, Device Frame, Lens Zoom, Video Hover, Image Accordion, Audio Wave |
| `feedback` | Shape Loader, Step Progress, Success Burst, Skeleton Shimmer, Empty State, Rating Input, Upload Status |
| `data` | Number Roll (*, định dạng theo ngôn ngữ), Mini Bars, Activity Timeline, Heat Calendar, Gauge, Kanban Board, Data Table, Compare Table |
| `ai` | Prompt Box, Streaming Text, Chat Thread, Thinking Steps, Source Chips, Voice Orb |
| `blocks` | Hero, Features, Pricing, FAQ, Testimonials, Logo Wall, Call to Action, Footer |
| `pages` | SaaS Landing, Portfolio, Waitlist, App Dashboard |
