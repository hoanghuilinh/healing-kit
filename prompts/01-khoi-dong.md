# 01. Khởi động (dán một lần, ở phiên đầu)

Mở phiên Claude Code mới với repo `healing-kit` (gắn thêm `healing-references`), rồi dán:

```
Mình muốn lập dự án mới: website kho component React đa dạng, thiên về hiệu ứng và landing page. Mình chủ yếu vibe code và đưa mẫu tham khảo, bạn học theo rồi làm thành bản riêng đưa vào website.

Đọc BAT-DAU-O-DAY.md, CLAUDE.md và mọi file trong docs/, rồi làm giai đoạn 1 trong docs/lo-trinh.md:

1. Dựng khung website theo docs/ui-rules.md, dùng bản mới nhất còn tương thích với nhau của các thư viện trong CLAUDE.md.
2. Làm registry để copy code và cài bằng shadcn CLI. Thử cài thật ở một dự án trống.
3. Làm CI chạy npm run check, gồm scripts/check-rules.mjs có sẵn.
4. Làm 6 component có dấu (*) trong lộ trình. Nếu mình có gửi mẫu bên dưới thì ưu tiên mẫu của mình, thay cho mục cùng danh mục.
5. Đưa mình 3 hướng giao diện bằng ảnh chụp website thật để chọn.

Bạn được tự quyết theo đề xuất của bạn và tự merge khi CI xanh, trừ các việc CLAUDE.md ghi là phải hỏi. Chưa nối Vercel, mình sẽ báo sau. Nếu tài liệu có chỗ mâu thuẫn hoặc lỗi thời, sửa tài liệu và báo mình.

Mẫu mình thích (bỏ trống cũng được):
1. [link] : thích [điều gì]
```

Muốn đổi tên dự án, thêm một dòng: `Tên dự án là ..., đổi mọi chỗ ghi Healing Kit.`
