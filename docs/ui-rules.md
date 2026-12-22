# Luật giao diện website

Sửa file này trước, rồi mới code. Chỗ ghi "đề xuất" chờ Linh duyệt ở giai đoạn 1.

## Nguyên tắc

- Component là nhân vật chính. Khung website trung tính, ít màu, không hiệu ứng cạnh tranh với component.
- Website tiếng Anh. Tài liệu làm việc tiếng Việt.
- Chỉ dùng token qua class. Không hex, không `style={{ color }}` ở khung website. Màu là thông số của hiệu ứng thì khai báo thành prop.

## Trang

| Trang | Nội dung |
|---|---|
| `/` | Một câu nói rõ kho có gì, component nổi bật chạy thật, danh mục, mới thêm |
| `/components` | Lưới, tìm kiếm, lọc theo danh mục và engine. Bộ lọc nằm trên URL |
| `/components/<slug>` | Xem trước lớn, bảng chỉnh thông số, tab Code và CLI, props, nguồn, component liên quan |
| `/docs` | Cài đặt, cách dùng, license |
| `/changelog` | Mới thêm, đã sửa |

## Trang component

- Khung xem trước có: sáng / tối, đổi bề rộng, chạy lại, toàn màn hình.
- Bảng chỉnh thông số sinh từ `controls`. Chỉnh xong thì code để copy phải theo đúng giá trị đang chọn.
- Nút Copy là hành động chính. Copy xong có phản hồi tại chỗ.
- Trên điện thoại: xem trước ở trên, thông số ở dưới, nút Copy dính đáy.

## Lưới

- Ô lưới hiện ảnh tĩnh, chỉ chạy thật khi hover, focus hoặc vào giữa màn hình trên cảm ứng.
- Tối đa 6 component chạy cùng lúc, trong đó tối đa 2 WebGL.
- Ô có cùng tỉ lệ, để cuộn không nhảy bố cục.

## Đề xuất chờ duyệt

Màu nhấn, font, bo góc, logo. Claude đưa 3 hướng bằng ảnh chụp website thật, Linh chọn một, rồi ghi vào đây.
