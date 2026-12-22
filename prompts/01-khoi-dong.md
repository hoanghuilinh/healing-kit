# 01. Khởi động (dán một lần, ở phiên đầu)

Mở phiên Claude Code mới với repo `healing-kit` (gắn thêm `healing-references`), rồi dán nguyên khối dưới. Không cần điền gì.

```
Xây website kho component React cho mọi loại nhu cầu: ô nhập liệu, điều hướng, lớp nổi, dữ liệu, giao diện AI, hiệu ứng, block và cả trang mẫu. Yêu cầu cao nhất: UX/UI chuyên nghiệp, dễ dùng. Mình muốn người dùng nhìn là thích, và mang được component về dự án trong dưới 1 phút.

Đọc CLAUDE.md và mọi file trong docs/. Bạn được tự do sáng tạo và tự quyết: hướng thiết kế, ý tưởng, tên, thứ tự làm. Đừng làm bản an toàn cho xong, hãy làm thứ bạn tự hào.

Giai đoạn 1:
1. Dựng 3 hướng thiết kế khác nhau rõ rệt, tự chấm theo docs/ui-rules.md, chọn một và đi tiếp. Gửi mình ảnh cả 3.
2. Dựng website, registry, CI theo tài liệu, dùng bản mới nhất còn tương thích với nhau của các thư viện. Thử copy code và cài bằng shadcn CLI thật ở một dự án trống.
3. Làm 8 component có dấu (*) trong docs/lo-trinh.md.
4. Tự chấm theo docs/chuan-ux.md, sửa rồi mới báo.

Xong thì làm liền giai đoạn 2 theo lô 5 đến 8 component, mỗi lô gửi mình một trang xem lại. Không dừng chờ mình, trừ các việc CLAUDE.md ghi là phải hỏi. Tự merge khi CI xanh. Chưa nối Vercel, mình sẽ báo sau.

Mẫu để quan sát, đúng mức nguồn trong docs/nguon-tham-khao.md:

Được đọc code (MIT, Apache), nhớ ghi nguồn nếu lấy:
- Marquee: https://magicui.design/docs/components/marquee : lặp liền mạch, dừng khi rê chuột
- Number Ticker: https://magicui.design/docs/components/number-ticker : số chạy rồi dừng êm
- Dock: https://magicui.design/docs/components/dock : phóng to theo con trỏ
- Text Animate: https://magicui.design/docs/components/text-animate : chữ hiện theo từng từ
- Mesh Gradient: https://shaders.paper.design/mesh-gradient : màu chảy chậm, có chiều sâu

Chỉ xem kết quả, không mở code:
- https://ui.aceternity.com/components/3d-card-effect : các lớp trong card tách nhau khi nghiêng
- https://ui.aceternity.com/components/sticky-scroll-reveal : chữ cuộn, hình đứng yên đổi theo
- https://reactbits.dev/text-animations/split-text : nhịp xuất hiện của chữ

Cách tổ chức website, học điểm mạnh và sửa điểm yếu:
- https://ui.shadcn.com/blocks : xem trước, đổi bề rộng, lệnh CLI
- https://reui.io và https://coss.com/ui : cách sắp nhiều ví dụ cho một component
- https://21st.dev : cách khám phá một kho lớn

Đây chỉ là điểm xuất phát. Tự tìm thêm mẫu và tự nghĩ ý tưởng mới.
```

Muốn đổi tên dự án, thêm một dòng: `Tên dự án là ..., đổi mọi chỗ ghi Healing Kit.`
