# Luật giao diện website

Sửa file này trước, rồi mới code. Chuẩn trải nghiệm: `docs/chuan-ux.md`.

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

## Hướng thiết kế

Linh giao Claude tự chọn (22/12/2026). Điểm xuất phát, được làm khác nếu đẹp hơn:

- **Ý tưởng: phòng trưng bày.** Tường yên tĩnh, tác phẩm lên tiếng. Nền trung tính, nhiều khoảng thở, chi tiết nhỏ làm rất kỹ.
- **Màu:** trung tính cho 95% giao diện, một màu nhấn dùng tiết kiệm cho trạng thái đang chọn. Sáng và tối đều là bản thiết kế thật, không phải bản đảo màu.
- **Chữ:** một font sans có cá tính vừa phải (thử Geist, Inter và một lựa chọn khác), một font mono cho code. Tối đa 5 cỡ chữ.
- **Khoảng cách, bo góc:** thang 4px; bo góc phần tử trong nhỏ hơn phần tử ngoài.
- **Chuyển động của khung website:** 120 đến 240 ms, chỉ để giải thích thay đổi.
- **Dấu ấn riêng:** ít nhất một chi tiết khiến người ta nhớ website, lấy từ chính nội dung kho (ví dụ trang chủ là một bức tường component sống).

**Cách chọn:** dựng 3 hướng khác nhau rõ rệt cho trang chủ và trang component, chấm từng hướng 1 đến 5 về: rõ ràng, dễ dùng, cá tính, tôn component, đẹp ở cả sáng và tối. Chọn hướng cao điểm nhất, đi tiếp luôn, gửi Linh ảnh cả 3 kèm lý do. Linh muốn đổi thì đổi sau.

**Tránh kiểu AI làm hay gặp:** gradient tím xanh, mọi thứ căn giữa, card giống hệt nhau xếp 3 cột, kính mờ khắp nơi, huy hiệu nhỏ trên tiêu đề hero, chữ gradient, số liệu bịa.

Chốt xong thì ghi token, font, màu cụ thể vào đây.
