# Chuẩn component

## Cấu trúc

```
registry/kit/<slug>/
  <slug>.tsx     component, tự chạy được khi dán vào dự án khác
  demo.tsx       ví dụ đẹp nhất, dùng cho trang xem trước
  meta.json      thông tin, thông số, nguồn
```

`registry.json` sinh từ các `meta.json`, không sửa tay.

## meta.json

```json
{
  "slug": "tilt-card",
  "title": "Tilt Card",
  "description": "Card that leans toward the pointer.",
  "category": "cards",
  "tags": ["hover", "3d"],
  "dependencies": [],
  "engine": "css",
  "status": "draft",
  "addedAt": "2027-01-05",
  "controls": [
    { "prop": "maxTilt", "type": "range", "min": 0, "max": 20, "step": 1, "default": 8 }
  ],
  "source": {
    "id": "other",
    "url": "https://example.com",
    "author": "",
    "changes": ["Nghiêng theo lò xo", "Bóng đổ đổi theo góc", "Chạy được bằng bàn phím"]
  }
}
```

- `engine`: `css`, `motion`, `webgl`, `canvas`. Website lọc theo trường này.
- `status`: `draft` (chưa duyệt, không hiện trên website), `stable`.
- `category`: một trong danh mục ở `docs/lo-trinh.md`.
- `source.id`: khoá trong `data/sources.json`. Tự nghĩ thì dùng `original`.

## Xong nghĩa là

**Dùng được**
- [ ] Dán vào dự án Next.js có shadcn là chạy, không cần sửa đường dẫn lạ
- [ ] Cài bằng `npx shadcn add` thành công ở một dự án trống
- [ ] Nhận `className`, `ref`; thông số có mặc định đẹp; có kiểu TypeScript
- [ ] Không giả định `window` khi render ở server

**Đẹp và chắc**
- [ ] Sáng và tối, 375px và 1280px, nội dung dài gấp đôi, nội dung tiếng Việt có dấu
- [ ] Có trạng thái đẹp khi đứng yên: ảnh chụp khung đầu tiên vẫn ra sản phẩm
- [ ] Chuyển động không tràn khung, không giật ở điểm lặp, không gần như đứng yên

**Trợ năng**
- [ ] axe 0 lỗi, dùng được bằng bàn phím nếu có tương tác
- [ ] `prefers-reduced-motion`: bản tĩnh vẫn đủ nội dung
- [ ] Chữ hiệu ứng: trình đọc màn hình đọc cả câu, không đọc từng ký tự
- [ ] Không chớp quá 3 lần mỗi giây
- [ ] Hiệu ứng hover có cách tương đương trên cảm ứng

**Nhẹ**
- [ ] Chỉ animate `transform`, `opacity` khi có thể
- [ ] Dừng khi ra khỏi màn hình và khi tab bị ẩn
- [ ] Gỡ listener, observer, vòng lặp, WebGL context khi unmount
- [ ] WebGL: giới hạn độ phân giải theo DPR, có ảnh thay thế khi không có WebGL

**Nguồn**
- [ ] `source` đầy đủ, đúng mức license, có notice nếu lấy code
