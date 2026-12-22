# Bài học từ Healing Icons

Những lỗi đã tốn thời gian thật. Đọc trước khi làm phần liên quan.

## Deploy
- **Vercel Hobby: 100 lượt deploy mỗi ngày, tính chung mọi dự án của tài khoản.** Healing Icons từng bị khoá 24 giờ. Tắt preview cho nhánh `claude/**` trong `vercel.json` (`git.deploymentEnabled`), gom 1 đến 2 lần merge mỗi ngày.
- Workflow tự commit lên `main` sau merge làm deploy hai lần. Mọi file sinh ra phải nằm sẵn trong PR.

## Chuyển động
- Nhìn mã không đủ. Tách khung hình thành một ảnh nhiều ô rồi xem bằng mắt.
- Kiểm tra bằng máy ba lỗi: tràn khung, gần như đứng yên, giật ở điểm nối vòng lặp.
- Tràn khung thì sửa biên độ chuyển động, không chữa bằng cách cho khung hiện phần tràn.
- Sửa mẫu rồi áp dụng cho cả nhóm cùng lỗi, đừng sửa một cái.

## Dữ liệu và tên
- Soát tên trước khi publish. Healing Icons phải đổi 23 tên sau khi phát hành, kéo theo redirect và tên cũ giữ lại.
- Đã publish thì không xoá hay đổi `slug` trực tiếp: thêm redirect và giữ tên cũ.
- File sinh tự động phải chạy lại ra đúng kết quả cũ, để diff trong PR đọc được.

## Kiểm tra
- Luật chỉ nằm trong tài liệu thì sẽ bị quên. Luật nào máy kiểm tra được thì đưa vào CI.
- Bộ dò tự động hay báo nhầm: thử với ca đúng và ca sai trước khi tin.
- Thử cài component ở dự án trống. Chạy được trong repo chưa có nghĩa người dùng cài được.

## Làm việc với AI
- Phiên cloud mất file chưa push. Commit sớm; mẫu gốc đẩy vào `healing-references`.
- `docs/HANDOFF.md` phải đủ để phiên mới làm tiếp mà không cần chat cũ.
- Duyệt theo lô trên một trang nhanh hơn nhiều so với hỏi từng cái.

## Tốc độ
- Đo từng loại trang, đừng chỉ đo trang chủ. Lighthouse chạy trên máy không có GPU nên WebGL lộ ra ngay; máy yếu của người dùng cũng gặp đúng việc đó.
- Sửa bằng cách bớt việc thật (vẽ ít pixel hơn, chạy muộn hơn), không dò xem ai đang đo.
- Ảnh hạt nhỏ chụp ở mật độ 1x trông như vỡ. Kiểm tra ảnh điện thoại ở 2x hoặc 3x.
- Đo cả 40 trang mới lộ Heat Calendar (77 điểm): hàng trăm ô mỗi ô một hiệu ứng, rê chuột là vẽ lại tất cả. Danh sách dài: cho hiệu ứng vào từng hàng, giữ lại phần không đổi.
- Lighthouse dao động tới 10 điểm. Trang nào sát 90 thì đo 3 lần, lấy số giữa.

## Component cuộn và lớp chuyển động
- `mouseenter` cũng bắn khi trang trượt dưới con chuột đứng yên. Danh sách mở theo hover phải nghe `mousemove`, nếu không người dùng Tab sẽ bị chuột "cướp" hàng đang mở.
- Class `scale-x-0` của Tailwind dùng thuộc tính `scale`, không phải `transform`: đặt `style.transform` bằng JavaScript thì hai cái nhân vào nhau, kết quả vẫn là 0.
- `text-decoration` của thẻ cha vẽ đè lên thẻ con: màu trong suốt sẽ bị chồng đậm dần, phải dùng màu đặc.
- React StrictMode dựng effect hai lần: hiệu ứng "chạy một lần lúc mở" phải đặt lại mốc khi dọn, nếu không ở máy dev sẽ không thấy gì.
