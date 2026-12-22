# Chuẩn UX của website

Mục tiêu: người lần đầu vào tìm được component hợp ý và mang về dự án trong dưới 1 phút, không cần đọc hướng dẫn.

## Bốn việc người dùng cần làm được

| Việc | Đạt khi |
|---|---|
| Hiểu trang này là gì | Đọc màn hình đầu là biết: kho gì, miễn phí không, dùng với công nghệ nào |
| Tìm | Tối đa 2 thao tác tới danh mục. Tìm theo tên, theo công dụng ("pricing"), chịu được lỗi gõ. Không có kết quả thì gợi ý mục gần nhất |
| Thử | Xem chạy thật ngay, không cần bấm. Chỉnh thông số thấy đổi liền. Có nút trả về mặc định |
| Mang về | Copy lệnh CLI hoặc code bằng một lần bấm. Thấy rõ cần cài thêm gì. Code copy đúng thông số đang chỉnh |

## Luật tương tác

- Mỗi màn hình có một hành động chính, nổi bật nhất.
- Mọi thao tác có phản hồi trong 100 ms. Tải lâu hơn 300 ms thì có skeleton đúng kích thước.
- Bộ lọc, tab, thông số nằm trên URL: gửi link là người khác thấy đúng như vậy. Bấm Back về đúng vị trí cuộn.
- Đủ trạng thái: mặc định, hover, focus, đang bấm, đang tải, trống, lỗi, tắt.
- Phím tắt: `/` hoặc Ctrl K tìm kiếm, Esc đóng. Dùng được toàn bộ bằng bàn phím, focus nhìn rõ.
- Vùng chạm tối thiểu 44px trên điện thoại. Không giấu chức năng sau hover.
- Lỗi nói rõ chuyện gì và làm gì tiếp, không đổ lỗi cho người dùng.
- Không popup, không chặn copy, không bắt đăng nhập.

## Chữ

- Nút là động từ: "Copy code", "Reset". Nhất quán một tên cho một thứ trên cả website.
- Mô tả component một câu, nói dùng để làm gì trước, trông thế nào sau.
- Không từ quảng cáo rỗng (stunning, beautiful, next-level).

## Tự chấm trước khi báo xong

Đóng vai ba người, đi hết bốn việc trên bản chạy thật bằng Playwright, chụp từng bước:
1. **Dev vội**, desktop: cần một bảng giá, vào từ Google thẳng trang component.
2. **Designer**, desktop: tìm cảm hứng, chưa biết tên thứ mình cần.
3. **Người dùng điện thoại**, 375px, mạng chậm.

Mỗi chỗ phải dừng lại nghĩ là một lỗi. Sửa xong lỗi chặn đường và lỗi gây khó mới báo Linh.
