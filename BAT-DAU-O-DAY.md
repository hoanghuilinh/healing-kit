# Bắt đầu ở đây

Bộ khởi động cho dự án kho component mới. Tên tạm: **Healing Kit** (repo `healing-kit`). Muốn tên khác thì nói ở prompt đầu tiên, Claude đổi hết.

## Các bước

1. Mở phiên Claude Code mới tại https://claude.ai/code, chọn repo `healing-kit`, gắn thêm repo private `healing-references` để cất ảnh, video mẫu.
2. Dán nội dung `prompts/01-khoi-dong.md`, kèm vài mẫu bạn thích nếu có.
3. Claude dựng website và 6 component mẫu. Bạn duyệt giao diện trên ảnh chụp.
4. Nối Vercel khi muốn có link: https://vercel.com/new
5. Từ đó, mỗi lần có mẫu hay: dùng `prompts/02-them-tu-mau.md`.

## Trong bộ này có gì

| File | Để làm gì | Ai đọc |
|---|---|---|
| `CLAUDE.md` | Luật lâu dài, Claude tự đọc mỗi phiên | Claude |
| `docs/nguon-tham-khao.md` | Nguồn nào được lấy code, nguồn nào chỉ được học ý tưởng | Bạn và Claude |
| `docs/chuan-component.md` | Một component thế nào là xong | Claude |
| `docs/ui-rules.md` | Luật giao diện website | Claude |
| `docs/lo-trinh.md` | Lộ trình, danh mục, 30 component đầu | Bạn và Claude |
| `docs/bai-hoc.md` | Lỗi đã gặp ở Healing Icons, tránh lặp lại | Claude |
| `docs/HANDOFF.md` | Trạng thái, việc tiếp theo, quyết định đã chốt | Bạn và Claude |
| `data/sources.json` | Bản máy đọc của danh sách nguồn | Script |
| `scripts/check-rules.mjs` | Tự chặn vi phạm: icon sai bộ, dấu gạch ngang dài, thiếu nguồn, lấy code nguồn cấm | CI |
| `.claude/skills/component-from-reference/` | Quy trình biến mẫu thành component | Claude |
| `prompts/` | Câu lệnh soạn sẵn để dán | Bạn |

## Bốn quyết định mình chọn sẵn (đổi được)

1. **Tách khỏi Healing UI.** Healing UI là design system theo Figma của bạn (Button, Input, Select). Healing Kit là kho component trình diễn và hiệu ứng cho landing page. Để hai kho không làm trùng, các control cơ bản không làm lại ở đây.
2. **Chất lượng trước số lượng.** Mốc đầu là 30 component chỉn chu, không đua 12.000. Chạy theo số lượng thì không kịp duyệt bằng mắt.
3. **Người dùng copy code hoặc cài bằng shadcn CLI**, không làm gói npm lúc đầu.
4. **Miễn phí, MIT.** Muốn có bản Pro sau này thì cần quyết trước khi publish nhiều component.
