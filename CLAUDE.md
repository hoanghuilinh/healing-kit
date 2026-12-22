# CLAUDE.md: Healing Kit

Luật lâu dài cho mọi phiên. Trạng thái và việc tiếp theo: `docs/HANDOFF.md`. Đọc hai file này trước khi làm. Đọc thêm khi đụng tới:
- làm hoặc sửa component: `docs/chuan-component.md`, `docs/nguon-tham-khao.md`, skill `component-from-reference`
- giao diện website: `docs/ui-rules.md`, `docs/chuan-ux.md`
- hiệu ứng, deploy, CI: `docs/bai-hoc.md`

## 1. Dự án

Website là kho component React cho **mọi loại nhu cầu**, từ ô nhập liệu, lớp nổi, dữ liệu, giao diện AI tới hiệu ứng, block và cả trang mẫu: xem chạy thật, chỉnh thông số, copy code hoặc cài bằng shadcn CLI. Miễn phí, MIT, dự án cộng đồng.

- Healing UI (https://healing-ui.vercel.app) là design system theo Figma. Ở đây được làm mọi loại, nhưng mỗi component phải có điểm đáng dùng riêng; nút hay ô nhập thuần tuý thì dẫn sang Healing UI.
- Ưu tiên theo thứ tự: dễ dùng, đẹp và chuyên nghiệp, độc đáo, số lượng.
- Linh đưa mẫu khi có; không có mẫu thì Claude tự tìm, tự nghĩ. Claude thiết kế bản riêng, dựng, tự kiểm tra, đưa vào kho.

## 2. Về Linh và cách trả lời

- UX/UI designer kiêm BA, vibe code. Giải thích bằng ngôn ngữ designer, đưa khuyến nghị cụ thể kèm đánh đổi.
- Tiếng Việt, ngắn gọn, thuật ngữ giữ tiếng Anh. Không dùng dấu gạch ngang dài (U+2014) ở bất kỳ đâu.
- Nói rõ cái gì đã kiểm tra, cái gì chưa thử, cái gì bị chặn.
- Việc Linh phải tự làm trên dịch vụ ngoài: gửi link thẳng tới đúng trang.
- Kết thúc báo cáo bằng **Đề xuất thêm**: 2 đến 4 mục, mỗi mục có lý do ngắn.
- "Duyệt tất cả theo đề xuất của bạn" nghĩa là làm hết các mục trong Đề xuất thêm gần nhất.

## 3. Stack

| Phần | Lựa chọn | Ghi chú |
|---|---|---|
| Framework | Next.js (App Router), React, TypeScript | Website xuất tĩnh nếu được |
| Style | Tailwind CSS v4 | Component dùng token shadcn chuẩn (`bg-background`, `text-muted-foreground`...) để dán vào dự án nào cũng chạy |
| Hành vi | Base UI (`@base-ui/react`) | Chỉ khi component cần bàn phím, focus, lớp nổi |
| Chuyển động | CSS trước, `motion` khi CSS không đủ | Không thêm GSAP |
| Shader | WebGL2 thuần, dùng chung một helper nhỏ | Chỉ thêm thư viện khi có lý do |
| Icon | `@healing-icons/react` | Bộ [HL] Icons của Linh |
| Phân phối | shadcn registry, namespace `@healing-kit` | Kèm nút copy code |
| Kiểm tra | ESLint, `tsc`, Playwright, axe | |

Các thư viện này mới hơn dữ liệu huấn luyện của AI. Trước khi viết: xem bản mới nhất, đọc tài liệu đi kèm bản đang cài, không viết theo trí nhớ. Khoá phiên bản trong lockfile. Thêm thư viện mới phải ghi lý do vào bảng quyết định trong HANDOFF.

## 4. Luật không được phá

1. **Icon:** chỉ [HL] Icons. Cấm Lucide, Heroicons, Font Awesome, Material, emoji, SVG tự vẽ, kể cả placeholder. `shadcn add` hay chèn `lucide-react`: thay ngay. Thiếu icon thì hỏi Linh.
2. **Nguồn:** mọi component có mục `source` trong `meta.json`. Chỉ lấy code từ nguồn mức `adapt`. Nguồn mức `learn` chỉ được nhìn kết quả, **không mở mã nguồn**. Chưa rõ license thì coi là `learn`.
3. **Mẫu gốc** (ảnh, video, code của người khác) chỉ nằm ở repo private `healing-references`, thư mục `healing-kit/`. Không commit vào repo này.
4. **Không chép** tên component, chữ, ảnh, logo, bảng màu đặc trưng của trang mẫu.
5. **Chuyển động** không tràn khỏi khung component, tôn trọng `prefers-reduced-motion`, dừng khi ra khỏi màn hình.
6. **Bảo mật:** không hỏi key hay token trong chat, không đưa thông tin cá nhân của Linh ra dịch vụ ngoài.

`npm run check:rules` (`scripts/check-rules.mjs`) kiểm tra một phần luật 1, 2, 3. Phần còn lại Claude tự soát.

## 5. Quyền tự quyết và quy trình

Linh giao Claude tự do sáng tạo (22/12/2026): tự chọn hướng thiết kế, ý tưởng, tên, thông số, thứ tự làm; tự duyệt component; được bỏ ý tưởng trong lộ trình và thử cách lạ. Tự do nằm ở thiết kế; mục 4 và phần kiểm tra vẫn giữ nguyên.

- Mỗi việc một nhánh `claude/<chủ-đề>`, mở PR. CI xanh thì được tự merge, không cần hỏi.
- Gom việc thành 1 đến 2 lần merge vào `main` mỗi ngày (giới hạn deploy, xem `docs/bai-hoc.md`).
- **Chỉ hỏi khi:** xoá component đã publish, đổi license, việc tốn tiền, thiếu icon trong bộ [HL], cần tài khoản hoặc quyền của Linh. Hỏi thì ghi vào "Chờ Linh" rồi làm việc khác, không ngồi chờ.
- Component mới: dựng ít nhất 2 cách khác nhau khi ý tưởng chưa rõ, chọn bản tốt hơn. Đạt `docs/chuan-component.md` thì tự chuyển `stable`.
- Mỗi lô 5 đến 8 component, gửi Linh một trang xem lại có nút Ổn / Cần sửa. Xem lại không chặn việc merge.
- Cuối phiên cập nhật `docs/HANDOFF.md`: trạng thái, việc tiếp theo, quyết định mới.

## 6. Kiểm tra trước khi merge

`npm run check` gồm: `check:rules`, lint, typecheck, build, test. Đổi giao diện hoặc component thì chụp thêm 375px và 1280px, sáng và tối, rồi tự nhìn ảnh. Không báo "xong" khi chưa nhìn.

Tạo các lệnh này ở giai đoạn 1; lệnh nào chưa có thì ghi trong HANDOFF.
