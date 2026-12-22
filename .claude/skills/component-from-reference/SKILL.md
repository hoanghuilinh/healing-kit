---
name: component-from-reference
description: Làm component mới cho Healing Kit, từ mẫu tham khảo (link, ảnh, video, đoạn code) hoặc từ ý tưởng tự nghĩ. Dùng khi làm component trong lộ trình, khi Linh gửi mẫu, nói "làm giống cái này", "thêm component này", "học theo trang này".
---

# Từ mẫu hoặc ý tưởng thành component

Tự nghĩ, không theo mẫu nào: ghi `source.id` là `original`, bỏ qua bước 1 và 2, bắt đầu từ việc trả lời "ai dùng, để làm gì, có gì hơn thứ đã có".

## 1. Xếp mức nguồn
Tra `data/sources.json`. Chưa có thì tìm license, trích câu quyết định, thêm vào danh sách. Không rõ là `learn`.
- `adapt`: được đọc và sửa code, ghi nguồn.
- `learn`: chỉ xem kết quả hiển thị. Không mở repo, tab Code, hay file JS của trang.
- Linh dán code không rõ nguồn: hỏi lấy từ đâu; chưa biết thì chỉ dùng để hiểu hiệu ứng, không chép.

## 2. Quan sát
Chụp mẫu ở nhiều thời điểm (Playwright, khoảng 12 khung cho một chu kỳ, cả lúc hover) và ghép thành một ảnh. Trang chặn trình duyệt tự động thì dừng, nhờ Linh gửi ảnh hoặc video quay màn hình; không tìm cách vượt chặn.
Cất mẫu vào `healing-references/healing-kit/<slug>/`, không để trong repo này.

Viết bản mô tả ngắn: cảm giác, phần tử chuyển động, thứ tự, thời lượng, easing, phản ứng với người dùng, điểm hay nhất, điểm yếu.

## 3. Kiểm tra trùng
Tìm trong `registry/kit/` và Healing UI. Gần giống thì đề xuất thêm variant thay vì component mới.

## 4. Thiết kế lại
Giữ điều làm mẫu hay. Đổi ít nhất 3 điểm có chủ đích, ưu tiên sửa điểm yếu của mẫu (trợ năng, cảm ứng, hiệu năng, thiếu thông số). Đặt tên riêng. Ghi `source.changes`.

## 5. Dựng
Theo `docs/chuan-component.md`. Chọn engine nhẹ nhất làm được: CSS, rồi `motion`, rồi WebGL.

## 6. Tự kiểm tra
Đi hết danh sách "Xong nghĩa là". Tách khung hình bản của mình, đặt cạnh mẫu:
- Có đẹp bằng mẫu không? Chưa thì làm tiếp.
- Có dễ nhầm là một không? Có thì đổi thêm.

## 7. Đưa vào kho
Đạt hết thì tự chuyển `status` sang `stable` và merge theo lô. Gom 5 đến 8 component trên một trang riêng tư để Linh xem lại: bản chạy thật, thông số, điểm khác mẫu, nút Ổn / Cần sửa. Ảnh của mẫu chỉ để ở trang riêng tư. Linh bấm Cần sửa thì làm ở lô sau.
