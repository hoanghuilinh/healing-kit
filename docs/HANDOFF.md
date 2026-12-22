# HANDOFF

Cập nhật cuối mỗi phiên, giữ ngắn.

## Trạng thái

- Giai đoạn 1 và 2 xong: website, registry, CI, 40 component `stable`, đủ 14 danh mục, mỗi danh mục từ 2 trở lên.
- Mỗi component có test chung (axe sáng tối, 375px, chuyển động) và 12 component có test hành vi riêng ở `tests/behavior.spec.ts`.
- Chưa thử trên Safari và Firefox thật.

## Việc tiếp theo

1. Sửa theo phản hồi của Linh ở trang xem lại.
2. Giai đoạn 3: ảnh chia sẻ (OG), Lighthouse từ 90, SEO theo tên thật của trang.
3. Lô mới sau khi mở cửa: dày thêm Scroll, Feedback và Pages (mỗi mục mới có 2).

## Chờ Linh

- Nối Vercel: https://vercel.com/new (chọn repo `healing-kit`, giữ nguyên mọi mặc định). `vercel.json` đã tắt deploy cho nhánh `claude/**`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Website ở http://localhost:3100 |
| `npm run check` | Luật, file sinh, lint, kiểu, build, test |
| `npm run thumbs [slug]` | Chụp lại ảnh lưới và ảnh bức tường (cần `dev` đang chạy) |
| `npm run test:install` | Cài mọi component vào dự án trống rồi build |

## Quyết định đã chốt

| Ngày | Quyết định | Lý do |
|---|---|---|
| 22/12/2026 | Linh giao Claude tự điền và tự quyết mọi thứ, để AI tự do sáng tạo; yêu cầu UX/UI chuyên nghiệp, dễ dùng | Lời của Linh |
| 22/12/2026 | Làm mọi loại component, 14 danh mục | Lời của Linh ("mình muốn làm mọi thứ") |
| 22/12/2026 | Tên Healing Kit; miễn phí toàn bộ, license MIT | Claude chọn: cùng license với các dự án khác của Linh. Đổi license dễ nhất là trước khi ra mắt |
| 22/12/2026 | Claude tự chọn hướng thiết kế, tự chuyển component sang `stable` | Linh xem lại theo lô, không chặn tiến độ |
| 22/12/2026 | Hướng thiết kế: Phòng trưng bày | Chi tiết và điểm chấm ở `docs/ui-rules.md` |
| 22/12/2026 | Lệnh cài đi thẳng qua GitHub: `npx shadcn@latest add hoanghuilinh/healing-kit/<slug>` | Dùng được ngay, không chờ tên miền. `public/r/*.json` vẫn sinh sẵn để sau này dùng namespace `@healing-kit` |
| 22/12/2026 | Xem trước chạy trong iframe `/preview/<slug>` | Cô lập lớp nổi, bề rộng màn hình và theme; gửi thông số bằng postMessage |
| 22/12/2026 | Ghim TypeScript 6.0, shiki 4.8.0, Playwright 1.63.0 | typescript-eslint chưa nhận TS 7; shiki 4.8.1 thiếu gói con; Playwright khớp trình duyệt có sẵn trong phiên cloud |
| 22/12/2026 | Thêm `shiki` (tô màu code lúc build), `serve` (chạy bản tĩnh khi test), `@axe-core/playwright` | Chỉ dùng lúc build và test, người dùng không tải |
| 22/12/2026 | `source.relation: "idea"` | Phân biệt lấy ý tưởng với lấy code từ nguồn mở |
| 22/12/2026 | Component được dùng lại component khác trong kho qua `@/components/ui/<slug>` | Block và trang mẫu gọn, CLI tự kéo phần phụ thuộc; người copy tay thấy danh sách ở trang chi tiết |
| 22/12/2026 | Trang mẫu tự mang `main` và `h1`; khung xem trước nhường lại hai thẻ này | Dán về dự án là đúng cấu trúc ngay |
