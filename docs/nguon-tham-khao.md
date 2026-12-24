# Nguồn tham khảo: được lấy gì

Tra ngày 22/12/2026. License có thể đổi: kiểm tra lại khi lấy code. Đây là cách đọc điều khoản để làm việc an toàn, không phải tư vấn pháp lý.

Website này là kho component công khai, tức **phân phối lại component**. Nhiều nơi ghi "miễn phí" nhưng cấm đúng việc này.

## Được lấy và sửa code (`adapt`), kèm ghi nguồn

| Nguồn | License | Lưu ý |
|---|---|---|
| Magic UI, ReUI, coss ui, HyperUI, Tailgrids, ui-fx-kit, shadcn/ui | MIT | Chỉ phần miễn phí trong repo mở. Bản Pro thì không: ReUI Pro cấm đưa vào repo công khai |
| Uiverse | MIT (repo `galaxy`) | Lấy từ repo, ghi tên tác giả của element |
| CodePen | MIT với Pen công khai | Ghi tên tác giả và link Pen. Pen có thể chứa ảnh, thư viện của bên khác |
| Paper Shaders | Apache-2.0 | Giữ LICENSE và NOTICE, ghi rõ đã sửa gì |
| Shader Effects Inc. ([`shaders`](https://github.com/shader-effects-inc/shaders)) | MIT | 201 shader của gói, và 15 hiệu ứng ví dụ ở `packages/core/examples/agent` (kho chép và chỉnh, nằm trong nhóm Starters). App desktop, thư viện Pro và `<Preview>` có điều khoản riêng, không dùng. Linh báo 23/12/2026: đội ngũ đã đồng ý cho đưa vào website, kể cả mục đích thương mại, giống bản gốc cũng được |

## Chỉ học ý tưởng, không mở mã nguồn (`learn`)

| Nguồn | Vì sao |
|---|---|
| React Bits | Commons Clause: cấm bán, cấp phép lại, phân phối lại component, **kể cả bản chuyển đổi** |
| Animate UI | Commons Clause: cấm bán hoặc phân phối lại component ở dạng gốc. Để an toàn, coi như chỉ học |
| Aceternity UI | Cấm phân phối lại mã nguồn dù đã sửa |
| shadcn.io | Cấm phân phối lại block và component Pro, cấm dùng chúng làm thư viện UI, kể cả miễn phí |
| 21st.dev | Cấm phân phối lại nội dung khi chưa được phép; code thuộc từng tác giả. Component có repo gốc MIT thì lấy từ repo gốc |
| Shadcnblocks, Framer Marketplace | Chưa đọc được điều khoản, tạm coi là cấm |
| registry.directory | Chỉ là nơi tìm. Xem license của từng thư viện được dẫn tới |
| Ảnh, video, trang bất kỳ | Chưa rõ license |

## Học ý tưởng nghĩa là

**Được:** quan sát hiệu ứng gây cảm giác gì, phần tử nào chuyển động, thứ tự, nhịp, tương tác. Rồi tự thiết kế và tự viết.

**Không:** đọc hoặc dán mã nguồn, chuyển mã sang framework khác, giữ nguyên bố cục cùng màu, chữ, tên. Nếu đặt hai bản cạnh nhau mà người xem tưởng là một thì phải làm khác đi.

Mỗi bản học theo mẫu cần **ít nhất 3 điểm khác có chủ đích** (cách tương tác, hình khối, nhịp, công dụng, thông số chỉnh được), ghi vào `source.changes`.

## Ghi nguồn

- Mọi component: `source` trong `meta.json`.
- Mức `adapt` từ nguồn ngoài: thêm một mục trong `THIRD_PARTY_NOTICES.md` gồm slug, tên tác giả, link và nguyên văn license; để dòng ghi nguồn ở đầu file code.
- Trang component hiện "Dựa trên ..." hoặc "Lấy cảm hứng từ ..." kèm link.

## Thêm nguồn mới

Đọc license ở repo hoặc trang điều khoản, trích câu quyết định, thêm vào `data/sources.json` và bảng trên. Không tìm thấy license nghĩa là `learn`.

## Số liệu dùng trong demo

| Component | Số | Nguồn |
|---|---|---|
| Deep End | Ánh sáng tới 200 m và 1.000 m | [NOAA Ocean Service](https://oceanservice.noaa.gov/facts/light_travel.html), [NOAA Ocean Exploration](https://oceanexplorer.noaa.gov/facts/light-distributed.html) |
| Deep End | Tên các tầng nước | [NOAA JetStream](https://noaa.gov/jetstream/ocean/layers-of-ocean), [WHOI, vùng rãnh](https://www.whoi.edu/ocean-learning-hub/ocean-topics/how-the-ocean-works/ocean-zones/hadal-zone) |
| Deep End | Lặn giải trí tới 40 m | [PADI](https://www.padi.com/blog/how-deep-can-open-water-vs-advanced-divers-go/) |
| Deep End | Cá voi mõm khoằm Cuvier lặn 2.992 m | [Guinness World Records](https://www.guinnessworldrecords.com/world-records/70515-deepest-dive-by-a-mammal) |
| Deep End | Titanic, khoảng 3.800 m, tìm thấy năm 1985 | [WHOI](https://www.whoi.edu/press-room/news-release/titanic-40th/) |
| Deep End | Challenger Deep 10.935 m | [NOAA](https://repository.library.noaa.gov/view/noaa/33477) |
