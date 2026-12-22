# Bắt đầu ở đây

Bộ khởi động cho dự án kho component mới. Tên tạm: **Healing Kit** (repo `healing-kit`). Muốn tên khác thì nói ở prompt đầu tiên, Claude đổi hết.

## Các bước

1. Mở phiên Claude Code mới tại https://claude.ai/code, chọn repo `healing-kit`, gắn thêm repo private `healing-references` để cất ảnh, video mẫu.
2. Dán nội dung `prompts/01-khoi-dong.md`, không cần điền gì thêm.
3. Claude tự dựng website và làm component theo lô, gửi bạn trang xem lại. Bạn chỉ cần nói chỗ chưa ưng.
4. Nối Vercel khi muốn có link: https://vercel.com/new
5. Từ đó, mỗi lần có mẫu hay: dùng `prompts/02-them-tu-mau.md`.

## Trong bộ này có gì

| File | Để làm gì | Ai đọc |
|---|---|---|
| `CLAUDE.md` | Luật lâu dài, Claude tự đọc mỗi phiên | Claude |
| `docs/nguon-tham-khao.md` | Nguồn nào được lấy code, nguồn nào chỉ được học ý tưởng | Bạn và Claude |
| `docs/chuan-component.md` | Một component thế nào là xong | Claude |
| `docs/ui-rules.md` | Luật giao diện, hướng thiết kế | Claude |
| `docs/chuan-ux.md` | Thế nào là website dễ dùng, cách tự chấm | Claude |
| `docs/lo-trinh.md` | Lộ trình, 14 danh mục, 100 ý tưởng đầu | Bạn và Claude |
| `docs/bai-hoc.md` | Lỗi đã gặp ở Healing Icons, tránh lặp lại | Claude |
| `docs/HANDOFF.md` | Trạng thái, việc tiếp theo, quyết định đã chốt | Bạn và Claude |
| `data/sources.json` | Bản máy đọc của danh sách nguồn | Script |
| `scripts/check-rules.mjs` | Tự chặn vi phạm: icon sai bộ, dấu gạch ngang dài, thiếu nguồn, lấy code nguồn cấm | CI |
| `.claude/skills/component-from-reference/` | Quy trình biến mẫu thành component | Claude |
| `prompts/` | Câu lệnh soạn sẵn để dán | Bạn |

## Đã quyết sẵn (đổi được, chỉ cần nói)

1. **Làm mọi loại component**, 14 danh mục. Nút và ô nhập thuần tuý thì dẫn sang Healing UI để hai kho không trùng.
2. **Claude tự do sáng tạo** về ý tưởng, thiết kế, tên, thứ tự. Bạn xem lại theo lô.
3. **Vẫn giữ chặt:** không chép code nguồn cấm, chỉ dùng [HL] Icons, trợ năng, hiệu năng.
4. **Miễn phí, MIT.** Muốn có bản Pro thì nói trước khi ra mắt.
