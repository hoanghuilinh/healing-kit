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
| `/shaders` | 216 shader theo nhóm, tìm kiếm. Rê chuột là chạy ngay trong ô |
| `/shaders/<id>` | Như trang component, thêm: ảnh mẫu, ảnh và logo của người xem, nhìn ảnh gốc, chấm trắng chỉ chỗ đang kéo |
| `/sets`, `/sets/<slug>` | Bộ component theo việc đang làm, một lệnh cài cả bộ |
| `/docs` | Cài đặt, cách dùng, shader, license |
| `/changelog` | Mới thêm, đã sửa |

## Trang component

- Khung xem trước có: sáng / tối, đổi bề rộng, chạy lại, toàn màn hình.
- Bảng chỉnh thông số sinh từ `controls`. Chỉnh xong thì code để copy phải theo đúng giá trị đang chọn.
- Nút Copy là hành động chính. Copy xong có phản hồi tại chỗ.
- Trên điện thoại: xem trước ở trên, thông số ở dưới, nút Copy dính đáy.

## Trang shader

- Nhiều thông số (tới 29) thì chia nhóm đóng mở, mở sẵn nhóm đầu. Dưới 9 thông số thì trải phẳng.
- Trên điện thoại khung xem dính ở mép trên, để kéo núm là thấy đổi liền.
- Kéo một núm thì chỉ dòng code của núm đó được tô, để biết mình vừa đổi gì.
- Vòng focus ôm đúng thứ đang cầm (núm kéo), không ôm cả vùng chạm 44px: vùng ấy đè lên dòng tên.
- Hai núm không được trùng tên trong cùng một nhóm, và núm không có tác dụng thì bỏ (`idle` trong `data/shaders/`).
- Nút thước cạnh một cỡ hay một vị trí đổi cách đo, không đổi hình: bấm vào là ra đúng số pixel đang thấy, bấm lần nữa thì về phần trăm. Số pixel vừa kéo vừa gõ được. Cỡ tính bằng pixel là cả bề của hình, nên ghi rõ "px across", "px tall".
- Thả file nào lên khung hình cũng tự hiểu là ảnh, logo, model 3D hay video. File không dùng được thì nói lý do và cách xuất lại, hình đang xem đứng yên. Không file nào rời khỏi trình duyệt.
- Camera chỉ bật sau khi người ta bấm "Turn on the camera", kể cả khi mở link người khác gửi.

## Sửa code trên trang (nhóm Starters)

- Vào bằng "Edit the code" ngay dưới nút Copy, hoặc nút Edit trên thẻ code. Vào rồi thì khung xem và code đứng cạnh nhau, vừa một màn hình. Ra thì trang về như cũ, bản đã sửa vẫn còn.
- Chỉ mã shader sửa được. Phần còn lại của file để đọc, và trông khác hẳn: không nền, không vạch lề.
- Khung xem không bao giờ trống hay vỡ vì code gõ dở: bản mới chạy thử ở chỗ không ai thấy, chạy được mới lên khung.
- Hỏng thì nói đủ ba điều: dòng nào, sai gì, và hình đang xem là bản chạy được gần nhất. Lời nói để người chưa quen WGSL cũng hiểu, không chép nguyên lời trình biên dịch.
- Mỗi món có 3 đến 4 nút "Try a change": bấm là code đổi, dòng vừa đổi được cuộn tới và đánh dấu. Trên điện thoại code nằm dưới hàng nút, nên trang đứng yên và dòng trạng thái ghi số dòng để bấm tới. Người chưa biết WGSL bắt đầu từ đây.
- Bấm vào một con số thì có thanh kéo. Kéo thì hình chạy theo liền, không chờ dịch lại.
- Đường quay về luôn ở trước mắt: "Original code" đổi qua lại với bản của mình, undo đi qua mọi đoạn.
- Copy code và link chia sẻ luôn là bản đã sửa. Lệnh cài chỉ mang được bản gốc thì nói rõ ngay cạnh nó.
- Phím Tab vẫn để đi tiếp, không bị ô code giữ lại.

## Kéo lớp trên khung hình (Shader Mixer)

- Chọn lớp nào thì khung bao của lớp đó sáng lên một lúc rồi tắt, rê chuột vào hình thì hiện lại. Không chọn gì thì hình không bị che.
- Kéo bên trong là kéo thứ người ta nhìn thấy: shader có vị trí riêng (tâm hình tròn, hai đầu đường thẳng) thì dời vị trí đó, không có thì dời cả lớp. Kéo đường viền luôn là dời cả lớp, bốn góc để phóng, nút tròn để xoay.
- Lại gần giữa khung, mép khung, 100%, góc 45 độ thì tự vào đúng chỗ, có đường kẻ báo. Shift để đi thẳng, hoặc xoay từng 15 độ.
- Mọi tay nắm luôn nằm trong khung, dù lớp to hơn khung hay nhỏ như con tem.
- Số đang đổi hiện ngay dưới hình, cùng tên với núm ở bảng bên. Rê vào nhóm Layer position thì khung bao cũng hiện.
- Một lần kéo là một lần undo, kéo lâu bao nhiêu cũng vậy. Esc giữa chừng thì về chỗ cũ, Esc lần nữa thì cất khung bao. Người dùng đã tự cất thì không tự bật lại.
- Phím mũi tên dời 1%, thêm Shift thì 10%.
- Điện thoại phải bấm nút mới kéo được, vì lúc đó ngón tay trên hình không cuộn trang nữa. Hai ngón để dời, phóng và xoay cùng lúc. Xong thì bấm Done.
- Con trỏ vẫn tới được shader ở dưới, nên hiệu ứng nghe con trỏ vẫn chạy khi khung bao đang bật.

## Nhóm lớp và số đi theo lớp khác (Shader Mixer)

- Lớp nằm trong lớp khác thì thụt vào một bậc. Kéo sang phải, hay phím mũi tên phải, là đưa vào trong; sang trái là đưa ra ngoài.
- Thêm Group thì nó ôm luôn lớp đang nằm dưới nó, không ra một nhóm trống. Thêm lớp khi đang mở một nhóm thì lớp mới vào nhóm đó.
- Nhân đôi hay kéo một nhóm là làm với cả những lớp bên trong. Bỏ một nhóm thì lớp bên trong ở lại, chỉ ra ngoài một bậc.
- Lớp nào đang điều khiển lớp khác thì hàng của nó ghi "Drives ...", lớp đi theo thì ghi "Driven by ...". Xoá lớp nguồn thì số đó về mặc định, không để hình vỡ.
- "Covers" hỏi lớp này nằm ở đâu theo ba mức: cả khung, một phần của khung, một ô đo bằng pixel. Đổi giữa phần trăm và pixel thì ô nằm yên, số tự tính lại. Lớp đang phủ kín mà chọn mức khác thì bắt đầu bằng một ô nhỏ hơn khung để thấy ngay là nó đã thành ô. Chọn lại cả khung thì phủ kín trở lại.
- Tone mapping và màu P3 là của cả khung, nằm ở mục "Light and color" ngay dưới hàng Background, không nằm trong lớp nào.

## Lưới

- Ô lưới hiện ảnh tĩnh, chỉ chạy thật khi hover, focus hoặc vào giữa màn hình trên cảm ứng.
- Tối đa 6 component chạy cùng lúc, trong đó tối đa 2 WebGL.
- Ô có cùng tỉ lệ, để cuộn không nhảy bố cục.
- Dưới tên ghi loại component (`kind`), không ghi mô tả: người xem lướt theo loại, mô tả để ở trang chi tiết.
- Bộ lọc "Just added" lấy lô mới nhất theo `batch`.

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

## Đã chốt (22/12/2026): Phòng trưng bày

Ba hướng đã dựng và chấm: Phòng trưng bày 23/25, Bàn làm việc 19, Mục lục chữ lớn 17. Ảnh và mockup ở `healing-references/healing-kit/directions/`. Hướng 1 được chọn vì tôn component nhất ở cả sáng và tối; mượn bảng chỉnh kèm code sống của hướng 2.

- **Token** nằm hết trong `app/globals.css`, có hai bộ: tường của website (`:root`, `.dark`) và bộ neutral mặc định của shadcn cho khung xem trước (`:has(.stage)`), để thứ người dùng thấy giống thứ họ nhận.
- **Sáng:** tường thạch cao có ánh sáng từ trên (`wall`). **Tối:** tường tối, đèn rọi lên từng tác phẩm (`spotlight`). Không phải bản đảo màu.
- **Màu nhấn duy nhất:** `dot`, chấm đỏ như tranh đã có người mua, dán cạnh component người dùng đã copy hoặc cài (nhớ trong trình duyệt). Không dùng màu này cho việc khác.
- **Chữ:** Mona Sans (có tiếng Việt), Geist Mono cho code. Năm cỡ: `label` 13, `body` 15, `lead` 20, `title` 34, `display` 40 đến 64.
- **Góc:** khung tranh 3px, ô code và bảng nổi 16px, nút tròn hết cỡ.
- **Nhãn tác phẩm (placard):** tên, engine, dung lượng thật sau nén. Nằm dưới khung, không nằm trong card.
- **Bức tường trang chủ:** kích thước từng tác phẩm ở `data/wall.json`, script ảnh dùng chung file này.
- **Ảnh tĩnh:** `npm run thumbs` (cần `npm run dev` đang chạy). Đổi demo thì chụp lại, commit cùng PR. `tile` trong `meta.json` là bề rộng vẽ demo trong ô lưới (mặc định 800); component nhỏ để 480 đến 640 cho chữ đọc được.
