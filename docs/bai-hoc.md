# Bài học từ Healing Icons

Những lỗi đã tốn thời gian thật. Đọc trước khi làm phần liên quan.

## Deploy
- **Vercel Hobby: 100 lượt deploy mỗi ngày, tính chung mọi dự án của tài khoản.** Healing Icons từng bị khoá 24 giờ. Tắt preview cho nhánh `claude/**` trong `vercel.json` (`git.deploymentEnabled`), gom 1 đến 2 lần merge mỗi ngày.
- **Import repo lần nữa trên Vercel là tạo thêm một dự án mới** (tên có đuôi lạ như `-h7l6`), không phải cập nhật dự án cũ. Kho từng có ba bản giống hệt nhau vì vậy. Muốn lên bản mới thì chỉ cần merge vào `main`.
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

## Lớp nổi và kéo thả
- Lớp nổi mở sẵn trong demo sẽ tự lấy focus, và focus trong iframe là lấy luôn bàn phím của trang chứa. Thử bằng cách xem `document.activeElement` của trang ngoài.
- Đừng trộn `transitionDuration` inline với class `transition-none`: React báo xung đột và giảm chuyển động mất tác dụng. Truyền thời lượng qua biến CSS.
- Lớp tối của tour khoét lỗ bằng `clip-path: path(evenodd, ...)` thì phần trong lỗ nhận được cú bấm; dùng `box-shadow` khổng lồ hay `mask` thì không chặn được cú bấm ở ngoài.
- Kéo thả phải có đủ bốn đường: chuột, ngón tay (từ tay nắm, để vẫn cuộn được trang), phím mũi tên, và một menu "Move to".
- Thêm kiểu thông số mới trong `meta.json` thì `components/site/knobs.tsx` phải vẽ được; `generate` nay báo lỗi khi gặp kiểu lạ.

## Từ lô 8

- `Intl.DateTimeFormat.formatRange` cho ký tự khoảng trắng khác nhau giữa Node và trình duyệt, gây lỗi hydrate. Nối hai lần `format` thay vì dùng nó.
- `overflow-hidden` vẫn cuộn được bằng focus và `scrollIntoView`: hàng có chữ bị che sẽ trôi mất icon. Dùng `overflow-clip`, và `grid-cols-1` để cột không nở theo chữ dài nhất.
- Animation `fill: "both"` đặt lên `::view-transition-*` không tự mất khi chuyển cảnh xong: phải `cancel()`.
- Thẻ có nhiều phần chữ: đừng đặt `aria-label` chép lại chữ. Để chữ thật làm tên, phần thêm cho máy đọc thì dùng `sr-only`, phần lặp thì `aria-hidden`.
- Muốn chữ lớn chạm đúng lề thì phải trừ khoảng trống hai bên của chữ đầu và chữ cuối (`measureText().actualBoundingBoxLeft/Right`), không chỉ đo bề rộng dòng.

## Từ lô 9

- Vận tốc khi kéo phải quên theo thời gian (`keep = exp(-dt / 30ms)`), không theo số sự kiện. Lấy trung bình 50/50 thì người ta giữ yên rồi mới thả vẫn bị hất đi.
- Ngưỡng "thả ra thì mở hay đóng" tính theo thứ mắt thấy (chiều dài đã kéo), không theo biến bên trong (góc gập). Test kéo quá nửa đã bắt được lỗi này ở Unfold Card.
- Mép vật thể xoay trong phối cảnh lùi xa nên ngắn hơn `h * cos`. Tấm cao `h` nhìn từ khoảng cách `d`, trục xoay ở mép và gốc phối cảnh ở giữa dải: chiều cao thấy được là `2d*h*cos / (2d + h*sin)`.
- `rotateX` có phối cảnh làm chữ dài bị nghiêng như in nghiêng. Chữ trên trống thì bỏ phối cảnh, chỉ giữ độ dẹt.
- `<audio>` và `<img>` có thể tải xong trước khi React gắn sự kiện: đọc `readyState` lúc mount, đừng chỉ chờ `onLoadedMetadata`.
- Ảnh nhỏ của component kéo được: `SPECIAL.drag` trong `scripts/thumbs.mjs` giữ tay giữa chừng khi chụp.

## Từ lô 10

- Phần tử đổi cột (đổi cha) thì React vẽ lại từ đầu và mất focus. Nhớ `id` rồi trả focus trong `useLayoutEffect`. Test bàn phím bấm liền ba phím đã bắt được lỗi này ở Week Grid.
- `role="tree"` chỉ được chứa `treeitem` và `group`: dòng báo cho trình đọc màn hình phải nằm ngoài, cạnh cây.
- Nút có nhiều chữ bên trong thì bỏ `aria-label`, dùng chữ thật cộng một đoạn `sr-only`; chữ bị ẩn vì hẹp thì đặt `aria-hidden`.
- Gam màu sRGB trong OKLCH gần màu đen là hình nón: dưới độ sáng 0.08 số quá nhỏ để so, lấy mép ở 0.08 rồi thu theo tỉ lệ.
- Hình vẽ từng điểm trên canvas nhỏ rồi phóng to thì mép răng cưa: tô kín rồi `clip` bằng đường tính ở cỡ thật.
- Chữ cái lớn đầu đoạn: dùng `initial-letter`, đừng tự canh `float` với `line-height`.

## Từ lô 11

- `npm run build` kiểm tra kiểu cả thư mục `tests`: lỗi kiểu trong test làm build dừng, `out/` vẫn là bản cũ và test sau đó báo sai lung tung. Nối lệnh bằng `&&`.
- Popover Base UI ở màn thấp tự nhảy sang cạnh trái phải và che nút mở. Khay thả xuống thì đặt `collisionAvoidance={{ fallbackAxisSide: "none" }}` và cho danh sách cuộn.
- Lớp nổi mở sẵn thì cho focus vào khung (`initialFocus`), không để nút đầu tiên sáng viền như đã chọn.
- Cảnh vẽ bằng shader phải có đường chân trời và vật mốc (bờ, mặt trời, bóng) thì mắt mới đọc ra mặt nước; chỉ có sóng thì trông như bầu trời.
- Thứ xếp chồng xoay nghiêng: bấm đúng phần nhìn thấy, đừng test bằng tâm hộp vì lá trên đang che tâm.
- Đo được "không lộ góc trống" bằng cách đọc alpha bốn góc của ảnh đã cắt.
- Lúc gỡ component, `ResizeObserver` tạo trong `useEffect` có thể gọi thêm một lần khi ref đã rỗng. Giữ phần tử vào biến ngay đầu effect, đừng đọc `ref.current!` trong hàm gọi lại.

## Từ lô 12

- Thứ bấm được mà đang di chuyển: nhấn và thả có thể rơi vào hai phần tử khác nhau, trình duyệt gửi `click` cho phần tử cha chung. Nhớ mục tiêu lúc `pointerdown`, bắt `click` ở khung ngoài. Test lúc được lúc không ở Open Hand là lỗi thật, không phải lỗi test.
- `event.detail` của `pointerdown` luôn bằng 0; chỉ `click` mới dùng được `detail === 0` để nhận ra bàn phím.
- `flex-grow` cộng lại nhỏ hơn 1 thì hàng chỉ chia phần đó của khoảng trống. Lưới ảnh theo tỉ lệ phải nhân tỉ lệ lên (`shape * 100`).
- Thẻ dính (sticky) chồng nhau: lề dưới của mục dính tính vào điểm nhả. Lề dưới bù phần chênh, lề trên của mục sau trả lại, thì cả chồng rời đi cùng lúc.
- Link gãy hai dòng: neo lớp nổi vào `getClientRects()[dòng]`, không vào `getBoundingClientRect()`.
- Effect "bỏ qua lần đầu" bằng cờ `first` chạy sai ở StrictMode; so với giá trị lần trước thì đúng.
- Shader nhiều hạt: bỏ sớm điểm ảnh không chạm hạt nào (`continue` trước mọi phép tính), giữ khoảng cách hạt tối thiểu theo pixel để khung nhỏ không dày đặc, và vẽ 30 hình mỗi giây nếu chuyển động chậm (`createShader(host, code, density, 30)`). Long Exposure từ 69 lên 85 đến 89 điểm Lighthouse trên điện thoại giả lập không có GPU.
- `gl.getUniformLocation` mỗi khung hình bắt trang chờ GPU: helper giờ chỉ hỏi một lần cho mỗi tên.
- Vùng bấm tính theo "vị trí khi nằm yên" chỉ đúng khi đã nằm yên. Lúc còn đang vào chỗ, lấy phần tử thật dưới con trỏ.
- Cờ "vừa kéo xong, bỏ qua click" phải chừa bàn phím ra: `event.detail === 0` luôn là một lần bấm thật.

## Từ lô 13

- `cn("text-6xl leading-[1.05]", "text-[clamp(...)]")`: tailwind-merge bỏ luôn `leading` vì cỡ chữ mới đứng sau. Đổi cỡ chữ từ ngoài thì truyền lại `leading`.
- Chữ đổi độ đậm làm dòng gãy lại: giữ mỗi chữ cái trong ô rộng đúng lúc nghỉ, rồi đẩy các chữ khác bằng `transform`.
- `focus-within` giữ thanh dưới đáy hiện mãi sau một cú chạm; dùng `has-focus-visible` để chỉ giữ cho bàn phím.
- Trong `requestAnimationFrame`, đổi uniform không được tự vẽ thêm khi vòng lặp shader đang chạy: máy yếu bị dồn hàng, ngay cả chụp ảnh màn hình cũng kẹt.
- `aria-label` phải chứa đúng chữ đang hiện. Thêm phần đọc riêng bằng `sr-only` thay vì viết lại cả nhãn.

## Từ lô 14

- Vòng chuyển động chặn thời gian mỗi khung (`Math.min(50, now - last)`) sẽ chạy chậm hơn đời thật trên máy yếu. Lò xo: chia nhỏ bước rồi cộng đủ thời gian. Tiến dần kiểu `1 - exp(-dt)`: cứ dùng dt thật, chặn ở 1 giây.
- `SLOW=1 npx playwright test tests/behavior.spec.ts` cho trang chạy 4 khung hình mỗi giây, bắt được lỗi trên trước CI. Component có `requestAnimationFrame` thì chạy thêm lệnh này.
- Trong test, chờ theo điều kiện (focus đã vào, thẻ đã đáp) thay vì `waitForTimeout`.
- Playwright `getByRole` vẫn thấy phần tử nằm trong `inert`.

## Từ lô 15

- Chữ đổi màu theo mép ảnh đang mở: đặt bản sao chữ trắng (`aria-hidden`, `inert`) ngay trong lớp ảnh rồi cắt cả hai bằng một `clip-path`. Đổi `color` theo thời gian luôn có lúc chữ trùng màu nền.
- Chuyển thẳng từ lớp này sang lớp kia: lớp cũ nằm yên bên dưới tới khi lớp mới phủ kín, không đóng cùng lúc, nếu không nền sẽ nháy.
- Lưu bất đồng bộ cần hai mốc: "chữ vừa gửi đi" để Esc quay về, và "chữ chắc chắn đã lưu" để lùi khi hỏng. Chỉ giữ một mốc thì Esc giữa lúc đang lưu trả về chữ quá cũ.
- Nút biến mất sau khi bấm (nút Play to) làm focus rơi về `body`, phím tắt chết theo. Chuyển focus về khung chứa.
- Tua video để xem trước: mỗi lúc chỉ một lần nhảy, `onSeeked` mới nhảy tiếp tới vị trí mới nhất. Bản video phụ chỉ tải khi có người chạm vào thanh thời gian.

## Từ lô 16

- Shader giọt nước: tính độ nghiêng bằng công thức (`-2 * d / r`) thay vì gọi hàm độ cao 3 lần để trừ nhau. Số ngẫu nhiên cho một dãy ít phần tử dùng `fract(i * hằng số vô tỉ)`, rẻ hơn hash và rải đều hơn. TBT từ 2260 xuống khoảng 500 ms.
- Phím tắt đổi phần đang giữ focus: đưa focus sang chỗ mới ngay trong lúc xử lý phím, không đợi khung hình sau, nếu không phím gõ liền sau đó rơi mất.
- Phần trăm trong khung có `padding` tính trên phần ruột: bề rộng slide và khoảng đệm hai bên phải cùng một đơn vị (`cqw`).
- `<input>` trong lưới co theo chữ: để `w-0 min-w-full`, nếu không bề rộng gốc 20 ký tự của nó thắng.
- Vùng `role="status"` nằm trong nút làm hỏng tên của nút; đặt nó bên cạnh, trong `sr-only`.
- Đếm ngược khi người dùng giảm chuyển động: số chỉ đổi mỗi phút.
- Ảnh dither hay pixel nén lossy vừa nặng vừa vỡ khối. Chụp đúng cỡ (dpr 1) rồi nén webp lossless: 153 KB còn 12 KB, LCP trang chủ từ 3,1 s còn 1,2 s. Bật bằng `dots: true` trong `scripts/thumbs.mjs`.

## Từ lô 17

- `querySelector("a, b, c")` trả phần tử đứng trước trong trang, không phải theo thứ tự ưu tiên của danh sách. Muốn ưu tiên thì gọi từng cái nối bằng `??`.
- Trong shader, bẻ toạ độ để cong hàng loạt ngọn cỏ thì độ dốc của phép bẻ phải nhỏ hơn 1, nếu không hình gập lại thành chữ U. Tác động mạnh ở một chỗ (đè cỏ) thì tính riêng cho từng ngọn.
- Chữ `muted-foreground` trên nền `secondary` ở theme sáng chỉ đạt 4,34:1. Trên nền đó dùng `text-secondary-foreground/75`.
- Bộ lọc số: ghi "at least" và "at most" vì hai chữ này nói rõ có tính cả số đó; gợi ý không làm đổi kết quả thì xếp cuối.
- Website: Next có sẵn một phần tử `role="alert"` (route announcer), nên test tìm `alert` phải giới hạn trong form.

## Từ lô 18

- Hình chậm (địa cầu tự xoay) vẽ cách một khung hình là đủ, mắt không thấy khác. Lớp bóng đổ tính ở cỡ nhỏ rồi phóng to; riêng mép cầu quá dốc nên thành răng cưa, phải tách ra vẽ bằng gradient. TBT từ 570 xuống khoảng 330 ms.
- Chữ trên kính trong: thay nền bằng đen, trắng, đỏ, vàng rồi đọc màu pixel để đo tương phản. Đặt `contrast()` và `brightness()` ngay trong `backdrop-filter` giữ được 4,5:1 mà kính vẫn trong.
- `CSS.supports("backdrop-filter", "url(#a)")` đúng không có nghĩa là trình duyệt vẽ được. Phải nhận diện Chromium và có bản kính mờ thay thế.
- Nhận `style` từ người dùng thì tách riêng rồi gộp. Để nó trong `{...props}` đứng sau là mất hết biến CSS của component.
- Component hiện giờ thật: test khoá đồng hồ bằng `page.clock.setFixedTime`, nếu không sẽ đỏ ngẫu nhiên đúng lúc sang phút.
- Trang đang trượt mượt tới một mục thì cú cuộn chuột bị nuốt. Test phải đợi `scrollY` đứng yên rồi mới cuộn tiếp.
- Hai mẩu chữ trong một nút đặt cạnh nhau bằng `gap` vẫn dính nhau khi lấy chữ ra ("Lisbon13:00"). Thêm `{" "}` giữa chúng.

## Từ lô 19

- Test đỏ trên CI mà ở máy mình xanh: đừng đoán, đẩy lên một test đo tạm để máy CI tự khai (loại CPU, số khung hình thật, thời gian mỗi lần chụp), đọc xong thì gỡ. Lần này thủ phạm là cờ `--use-angle=swiftshader` trong cấu hình test: máy CI tưởng có card đồ hoạ nên vẽ cả trang qua lớp giả lập, có trang 3,6 giây mới được một khung. Bỏ cờ là hết, WebGL vẫn chạy bằng phần mềm như cũ.
- React xoá `ref` trước khi dọn effect. Một nhịp `requestAnimationFrame`, timer hay observer còn chờ sẽ đọc phải `null`. Giữ phần tử vào biến ở đầu effect; ESLint (`kit/late-ref`) giờ bắt lỗi này, đã sửa 11 món cũ.
- Component nằm trong tab đang đóng có khung rộng 0. `createImageData(0, ...)` ném lỗi, cỡ chữ của phần tử đã gỡ là `NaN`. Test chung giờ ẩn rồi hiện lại từng món.
- `<table className="sr-only">` không co về 1px, nó kéo dài trang. Bọc bảng trong `<div className="sr-only">`.
- Nút đổi nhãn tại chỗ (Hold thành Go on) mà `key` là nhãn thì React thay nút mới, focus rơi mất và Esc không còn tác dụng. Dùng `key` theo vị trí.
- Playwright `getByRole` vẫn đếm cả phần tử `inert`. Chọn bằng `:not([inert])` hoặc thuộc tính riêng.
- Mực trên nền tối: pha theo kiểu hấp thụ làm vàng hoá nâu. Trên nền đen để mực phát sáng đúng màu của nó, chỉ ghìm độ chói (tối đa 0,2) để chữ trắng còn đọc được.
- Nhiều phần tử cùng lệch theo cú cuộn: cho mỗi cái một giới hạn riêng. Chung một giới hạn thì cuộn nhanh là tất cả chạm trần và lại thẳng hàng.
- Gợi ý chữ mờ trong ô gõ: cú bấm đầu tiên chỉ để đặt con trỏ, bấm lần hai mới là nhận. Chèn bằng `document.execCommand("insertText")` để Undo còn chạy.
- Shader nặng ở lần vẽ đầu tiên, và trang phải đứng chờ lúc canvas được gắn vào. Cho vẽ vài bức ở hậu trường (canvas chưa gắn vào trang), hỏi card đồ hoạ xong chưa bằng `fenceSync`, xong mới gắn. Loose Ink từ 70 lên 93 điểm Lighthouse, thời gian chặn trang từ 7,1 giây xuống 0,3 giây; 9 nền dùng chung helper đều từ 92 trở lên.
- Cũng nhờ vậy mà đo được máy có theo kịp không trước khi trang kịp giật: vẽ một điểm ảnh để biết độ trễ gốc, rồi so với cả bức. Chậm thì giữ hình tĩnh, vừa đủ sức thì bớt nửa số pixel.
- Đọc `film.mjs` hay ảnh tự chụp mà ra màu nền trơn: chưa chắc shader hỏng, có thể máy đang bận nên hình chưa tới. Chụp riêng từng trang trước khi kết luận.

## Từ lô 20

- Phần tử phóng to từ chỗ này sang chỗ khác phải là cùng một thẻ từ đầu tới cuối. Đổi `button` thành `div` giữa chừng là React gắn thẻ mới, chuyển động mất.
- Bố cục phụ thuộc hình dạng khung (treemap): đừng vẽ theo một cỡ đoán trước rồi sửa. Trên điện thoại mọi thứ nhảy chỗ lúc mở trang, CLS 0,115. Giấu bằng `invisible` tới khi đo xong, chữ vẫn có sẵn trong HTML.
- Hình vuông đang xoay thò bốn góc ra ngoài khung tròn, đủ làm trang điện thoại cuộn ngang. Bọc trong khung tròn có `overflow-clip`.
- Placeholder mờ bằng `opacity` khiến Chrome vẽ lại chữ thêm một lần sau khi trang đã yên. Dùng màu có độ trong (`placeholder:text-current/80`).
- Ô nhập số tự chèn khoảng trắng: con trỏ phải đứng sau đúng chữ số cũ, bấm xoá phải ăn vào chữ số chứ không ăn vào khoảng trắng. Bộ gõ đang ghép chữ thì chờ `compositionend`. Số full-width (`４２`) đưa về số thường bằng `normalize("NFKC")`.
- Tên prop trùng thuộc tính HTML (`part`, `title`) thì TypeScript báo lỗi TS2430. Đổi tên, hoặc `Omit`.
- `getComputedTextLength()` không tính `textLength` như mắt thấy. Kiểm tra vòng chữ khép kín thì đo khoảng cách từ cuối chữ cuối tới đầu chữ đầu.
- Hàm gọi lúc render mà bên trong tạo ra handler có đọc `ref` thì React Compiler báo lỗi. Để handler ở ngoài, gom vào một object rồi trải ra từng ô.
- Quay chậm chuyển động CSS để soát: dùng `Animation.setPlaybackRate` qua CDP. Đồng hồ giả của Playwright chỉ điều khiển được JavaScript.

## Từ lô 21

- Icon [HL] không có `title` thì luôn `aria-hidden`, kể cả khi đã ghi `aria-label`. Icon mang nghĩa thì dùng `title`. `check:rules` giờ bắt lỗi này.
- Nút Stop đổi thành nút gửi ngay tại chỗ: React giữ nguyên thẻ và chỉ đổi `type`, nên chính cú bấm Stop lại gửi form. Cho hai nút hai `key` khác nhau.
- `aria-describedby` nhận một danh sách id cách nhau bằng dấu cách. Ghép id từ tên có dấu cách ("Old Harbour") là hỏng, dùng số thứ tự. Trỏ vào `<figure>` thì chỉ đọc được phần `figcaption`.
- Lớp nổi neo vào con trỏ chữ: khi khung thấp (điện thoại đang mở bàn phím), Base UI đẩy nó sang bên và đè lên dòng đang viết. Đặt `fallbackAxisSide: "none"` và cho danh sách cao tối đa bằng `--available-height`.
- Phim tua theo cuộn: mỗi lúc chỉ xin một khung, khung trước tới rồi mới xin khung sau. Xin dồn thì trình duyệt xếp hàng và hình chạy chậm hơn tay.
- Có biến thể theo khung (`@4xl:`) thì đừng ghi đè bằng `motion-reduce:`, thứ tự CSS không đảm bảo ai thắng. Đặt mọi thứ thuộc chuyển động dưới `motion-safe:`.
- Công cụ đặt nổi trên ảnh luôn che đúng chỗ người ta cần bấm. Đưa hết ra ngoài ảnh, ảnh để trống.
- Chọn một vật trong ảnh: so màu đã chia cho độ sáng thì bóng đổ không cắt vật làm đôi; lấy vùng lớn nhất còn đứng yên khi nới dần ngưỡng thì không cần chỉnh số cho từng ảnh.
- Nhuộm màu bằng blend "color" của canvas ra màu bẩn. Tính lại từng điểm theo độ sáng so với độ sáng trung bình của vật.
- Test nền WebGL đợi một mốc cố định thì đỏ trên máy CI không có card đồ hoạ. Đợi canvas có mặt rồi mới chụp.
- Ảnh lưới và khung thấp là chỗ lộ lỗi bố cục mà màn 900px không thấy: lần này lộ danh sách đè chữ và lớp bạc bị cắt.

## Từ lô 22

- Mọi thứ nằm trong `role="slider"` (và `button`, `img`, `tab`) đều bị trình đọc màn hình bỏ qua. Cả một bảng giờ bọc trong slider là mất hết chữ. Tách slider thành một lớp phủ trong suốt nằm trên bảng.
- `useSyncExternalStore` cho giờ hiện tại: bản dựng sẵn đừng trả về 0. Đồng hồ giả của Playwright hiểu `Intl.DateTimeFormat().format(0)` là "bây giờ", nên HTML và trình duyệt lệch nhau. Trả về 1.
- Component nói theo giờ thật thì ảnh lưới phải khoá giờ (`now` trong `SPECIAL` của `scripts/thumbs.mjs`), không thì mỗi lần chụp ra một ảnh khác.
- Trang 404 của Next đi kèm mọi trang khác. Thứ gì nó `import` thẳng thì trang nào cũng tải theo; lần này là cả danh mục 19 KB. Thứ nặng thì `import()` lúc cần. Kiểm tra bằng cách tìm một câu trong `out/_next/static/chunks/*.js` rồi xem trang nào gọi file đó.
- Tên và kiểu dùng ở trình duyệt để riêng một file (`lib/categories.ts`), tách khỏi file có dữ liệu. `import` một hằng số nhỏ cũng kéo theo cả JSON nếu file đó lọc dữ liệu ngay lúc mở.
- Con của lưới có nội dung `w-max` sẽ nong rộng cả lưới ở 375px. Đặt cột là `grid-cols-[minmax(0,1fr)]`.
- Chữ đứng một mình trong thẻ khối thì khung của thẻ rộng cả dòng. Muốn viền đúng chữ thì đo bằng `Range.getBoundingClientRect()`.
- Dựng cảnh bằng khoảng cách (SDF): khối bao trả về khoảng cách ngắn hơn tầm soi bóng khuất thì tường có vệt bẩn. Chỉ dùng khối bao khi còn cách xa hơn tầm đó.
- Ô nhập trong khối code nên có `font-size` 16px trên màn cảm ứng (`pointer-coarse:text-base`), không thì iPhone tự phóng to trang khi chạm vào.
- Ghi chú "đã xong bước 2" chỉ hiện khi quay lại. Hiện ngay lúc vừa bấm xong là nói lại điều người ta vừa làm.
- Nút có `role="combobox"` (ô chọn của Base UI) không lấy tên từ chữ bên trong: chữ đó là giá trị đang chọn. Đặt `aria-label="Country"` làm tên, để "Vietnam" ở trong làm giá trị.
- Nút thu còn mỗi icon trên điện thoại: giấu chữ bằng `max-lg:sr-only`, đừng dùng `hidden` kèm `aria-label`. Trên màn rộng axe so chữ nhìn thấy với `aria-label`, thừa một phím tắt "⌘K" cũng là lệch.
- `text-muted-foreground` trên `bg-muted` hay `bg-accent` chỉ được 4,34:1. Trên nền xám dùng `text-foreground/70`; dòng đang được chọn trong danh sách thì cho cả chữ phụ về màu chữ chính.
- Test "đứng yên" so hai ảnh chụp: để Playwright giấu con trỏ chữ lúc chụp thì Chrome vẽ lại ô nhập và góc bo lệch vài điểm màu. Tự chèn `caret-color: transparent` từ đầu rồi chụp với `caret: "initial"`.

## Từ lô 23

- Đơn vị `cqw` đặt trên chính phần tử `@container` thì tính theo khung cha. `perspective` theo `cqw` phải nằm ở phần tử con.
- Thuộc tính `scale` nhân luôn cả quãng dời của `transform`. Vừa dời vừa phóng thì dùng `translate`, `rotate`, `scale` riêng, đừng trộn với `transform`.
- `transform-style: preserve-3d` để Chrome tự sắp lớp thì mặt phẳng lớn bị cắt hoặc biến mất. Cảnh vài mặt phẳng: mỗi mặt tự mang camera trong `transform` của nó và đặt thứ tự từ xa tới gần trong HTML.
- `container-type` ở gốc biến gốc thành khung neo của mọi phần tử `fixed` bên trong. Trang mẫu dùng `md:`, `lg:`, không đặt `@container` ở gốc.
- Khối `sticky` chỉ dính trong khung cha của nó. Giỏ hàng nằm trong phần đầu trang thì trôi mất khi cuộn qua phần đó.
- Vật lý hộp chồng nhau: tính độ nảy của mọi điểm chạm trước, rồi mới cộng lại lực đỡ của bước trước. Làm ngược thì đống vật tự sinh năng lượng và rung mãi.
- Hàm `useEffectEvent` gọi từ `requestAnimationFrame` có thể chạy sau khi component đã gỡ. Truyền phần tử vào, đừng đọc `ref.current!` trong đó; ESLint (`kit/late-ref`) giờ bắt cả lỗi này.
- Người dùng dừng tay rồi mới thả thì không phải là ném. Vận tốc chỉ tính từ chuyển động trong 90 mili giây cuối trước lúc thả.
- `listbox` luôn phải có ít nhất một `option`. Bản đồ trăm ghế chỉ đưa ra một lựa chọn là nhóm đang trỏ, còn lúc chưa trỏ thì là nhóm tốt nhất.
- `<style>` có `precedence` ở lại trang sau khi component đã gỡ. `@page` thì đừng dùng `precedence`, nếu không mọi trang khác của website cũng in không có lề.
- In một trang: đo bằng bản dàn ẩn ở sự kiện `beforeprint`, tìm `zoom` lớn nhất còn vừa. Kiểm bằng `page.pdf()` rồi đếm số tờ.
- Trang hứa ngày giao phải biết cuối tuần và ngày nghỉ. Bản đầu của Product Page hứa giao đúng Giáng sinh.
- Số năm kinh nghiệm thì làm tròn xuống.
- Đặt biến đường dẫn trước khi ghi file trong script. Biến rỗng thì ảnh rơi vào thư mục gốc.

## Từ lô 24

- Chuyển động kiểu "bay từ chỗ cũ sang chỗ mới" đo vị trí trong layout effect. StrictMode chạy effect hai lần, lần hai đo đúng lúc chuyển động đầu đang chạy nên ra quãng dời bằng 0. Trả về hàm dọn có `animation.cancel()`.
- Popup của Base UI phải còn ít nhất một `transition` khi đóng. Bỏ hết thì Base UI gỡ cả lớp phủ ngay lập tức, màn hình tối biến mất đột ngột. Muốn popup tự ẩn sớm thì thêm `invisible`, giữ nguyên transition.
- Đếm ngược để hoàn tác: rê chuột hay focus vào thì dừng đồng hồ, tab bị ẩn thì không trừ giờ. Trừ giờ và chốt ngay trong `setInterval`, đừng chốt bằng effect.
- Phần tử lớn hơn khung (ảnh vuông phủ khung dọc) thì đừng canh giữa bằng `grid place-items-center`: cột phình theo phần tử nên ảnh lệch sang phải. Dùng `absolute top-1/2 left-1/2 -translate-1/2`.
- Số tính bằng `Math.sin`, `Math.cos` mà ghi vào `style` thì phải làm tròn (`toFixed(2)`). Máy chủ và trình duyệt in ra số lẻ khác nhau ở chữ số cuối là lỗi hydration.
- `aria-live` hay `role="status"` phải nằm trên phần tử có mặt từ đầu và ở lại. Đặt trên phần tử có `key` đổi theo bước, hay nằm trong nút, thì trình đọc màn hình không đọc hoặc đọc hai lần.
- Test tìm nút theo tên mà nút có `role="status"` bên trong: chữ nằm trong vùng đó vẫn tính vào tên nút, nhưng cả hai cùng đổi chữ thì tìm theo chữ ra hai chỗ. Tách câu báo ra ngoài nút, để `sr-only`.
- Vẽ đồ ăn bằng shader: dựng bản đồ độ cao rồi tính sáng từ đó, thêm hạt dầu bóng và bóng đổ ngắn. Vật có số lượng thay đổi (trứng) thì vẽ rời, nền trong suốt, rồi xếp bằng CSS.
- `generate` chỉ kèm `hexToRgb` khi component có gọi. Shader không nhận màu thì file dán về gọn hơn, và ESLint của người dùng không báo hàm thừa.
- Bản đầu của việc trên tìm chữ `hexToRgb(` nên bỏ sót chỗ viết `flatMap(hexToRgb)`, ba nền cũ hỏng. `tsc` ở máy im lặng vì `registry/lib/shader.ts` không có `export`: TypeScript coi hàm trong đó là hàm chung của cả dự án. Đã thêm `export` để từ nay `tsc` báo ngay. Bài học: sửa script sinh file thì chạy test của mọi component dùng nó, không chỉ món đang làm.
- Đưa focus tới phần tử vừa hiện: `setState` trong `setTimeout` hay sau `await` thì React vẽ trễ hơn một khung hình trên máy chậm, nên `requestAnimationFrame(() => ref.current?.focus())` trượt mất. Dùng effect theo state. Trong sự kiện bấm thì `requestAnimationFrame` vẫn đúng.
- Vạch dày đặc (90 ngày) ở 375px: khe giữa các vạch xuống 1px, ngày có chuyện thì tô thêm nền nhạt cùng màu, không thì vạch đỏ mảnh quá mắt không thấy.
- Đếm bằng vạch tay: từ 2000 vạch trở lên thì mỗi vạch tính cho nhiều đơn vị, và nói rõ một vạch là bao nhiêu.
- Ô `palette` trong `controls` cần `options` dạng `{"Tên": "#mã"}` và `default` là tên.
- `onPointerEnter` của React không chạy khi phần tử che bên trên bị gỡ ngay dưới con trỏ (lớp nền hộp thoại vừa đóng). Thứ hiện ra ngay sau một lớp phủ thì dùng `onPointerOver`. Lỗi này chỉ hiện 1 lần trong 6, test chập chờn ở CI mới lộ ra: test chập chờn thì tìm nguyên nhân, đừng chỉ chạy lại.

## Từ lô 25

- `mask-image` cắt cả bóng đổ. Muốn bóng tràn ra ngoài thì `mask-clip: no-clip`, kèm `mask-size: 200%` và `mask-position: center`, không thì mặt nạ lặp lại ở phần tràn ra và hiện thành các cung lạ.
- Phần tử sẽ bị phóng to nhiều lần (máy quay bay tới một bức tranh): dàn ở cỡ gấp 4 rồi `scale: 1/4`. Trình duyệt làm tròn vị trí theo pixel của cỡ dàn, nên dàn nhỏ rồi phóng to thì khung lệch vài pixel. Vị trí thì đo bằng `getBoundingClientRect`, vì `offsetLeft` cũng bị làm tròn.
- Chữ "in ra giấy" bằng SVG filter: độ loang vừa phải thôi. Bản đầu của Rubber Stamp ăn mất nét, chữ APPROVED thành "AI PROVED".
- Hai trạng thái của một hàng (dòng gợi ý, rồi nút Undo) phải cùng chiều cao, không thì trang nhảy đúng lúc người ta vừa bấm.
- Chữ tự viết lại: giữ `key` của từ cũ bằng dãy con chung dài nhất (LCS), từ dài đổi chỗ thì ghép thêm. Từ giữ nguyên trượt bằng `element.animate`, từ mới tô nền. Dấu cách nằm trong cùng khối với từ (`white-space: pre`) để vệt tô liền mạch.
- Bảng hai chiều (XY pad) với trình đọc màn hình là hai `input type="range"`. Mũi tên nào thì focus sang thanh của chiều đó, người nhìn vẫn chỉ thấy một chấm.
- Giá trị `borderRadius` và `borderBottomLeftRadius` cùng lúc trong `style` thì React cảnh báo khi đổi. Viết đủ bốn góc trong một chuỗi.
- Nội dung chạy liên tục (đồng hồ hẹn giờ) nằm trong vùng `aria-live` thì bị đọc mỗi giây. Bọc nó bằng `aria-live="off"`.
- Sửa gì sau lần `generate` cuối cũng phải chạy lại, kể cả đổi một dòng class: CI so file sinh từng byte.
- Luật `kit/late-ref` giờ bắt cả đường vòng: hàm phụ của component đọc `ref.current!` mà được gọi từ observer, rAF hay `useEffectEvent`. Hàm phụ kiểu đó nhận phần tử làm tham số. Lần đầu bật đã tìm ra 5 chỗ ở các món cũ.
- Test đo toạ độ của thứ vừa đổi chỗ thì chờ nó đứng yên trước (`getAnimations().length === 0`). Máy tải nặng thì chuột tới nơi sau khi hàng đã trượt đi, và nhấc nhầm hàng khác.
- Kéo rồi bấm Esc để huỷ: nút chuột vẫn đang giữ, nên cú thả sau đó vẫn sinh ra `click`. Giữ trạng thái "đã huỷ" tới lúc thả rồi mới quên.
- Tên của nút (aria-label) phải chứa chữ đang hiện trên nút, vì người điều khiển bằng giọng nói đọc chữ họ thấy. axe báo `label-content-name-mismatch`.

## Từ lô 26

- Tailwind v4: `-translate-1/2` ghi vào thuộc tính `translate`, không phải `transform`. Tự viết thêm `translate(-50%)` trong `transform` là dịch hai lần.
- Biến thể giới hạn trên của container query viết là `@max-2xl:`, không phải `max-@2xl:` (viết sai thì im lặng, không báo gì). Phần tử mang `@container` không tự hỏi được bề rộng của chính nó: biến CSS đổi theo `@2xl:` phải nằm ở phần tử con.
- `text-muted-foreground` trên `bg-muted` chỉ đạt 4,34:1. Dùng `text-foreground/70`.
- `starting:` cũng là chuyển động: phải kèm `motion-reduce:transition-none` hoặc đặt dưới `motion-safe:`. Test "đứng yên" chụp ở 700ms và 1200ms bắt được đúng lỗi này.
- `dialog.showModal()` giành focus cho nút đầu tiên. Khung đứng cạnh trang thì đặt `dialog.open = true`; chỉ dùng `showModal()` khi nó che cả màn hình.
- `clip-path` đang nở thì bóng của lớp chưa cắt lộ ra ngoài. Cho bóng hiện dần sau, hoặc đặt bóng ở lớp ngoài.
- Nhiều đường nối chung một lối đi: vẽ đường đang được hỏi sau cùng, bằng màu đặc. Đường xám đè lên đường xanh thì người ta đọc nhầm.
- Hàm của người dùng trả Promise xong chưa có nghĩa là React đã vẽ dữ liệu mới. Muốn đếm "có mấy dòng mới" thì gọi thêm một lượt render rồi đếm trong layout effect. Máy nhanh không bao giờ lộ lỗi này.
- Bản đồ màu OKLab: ở mỗi độ sáng, vùng màu hiện được có hình khác nhau. Vẽ cả đường biên lớn nhất thật mờ phía sau thì người dùng hiểu kéo ra đó vẫn được, chỉ là phải đổi độ sáng.
- Đường biên của sRGB tính bằng sáu cạnh đỏ, vàng, lục, lam ngọc, lam, tím hồng: chính xác tuyệt đối và nhanh hơn dò từng độ sáng. Dò thì mép răng cưa.
- Kéo một thứ ra để bỏ: qua ngưỡng thì mọi thứ khác đổi theo ngay như đã bỏ, thả tay mới bỏ thật. Người ta thấy hậu quả trước khi quyết.
- Mô phỏng vải bằng verlet: bước nhỏ 1/480 giây, mỗi bước giải ràng buộc một lần, tốt hơn bước lớn giải nhiều lần. Thứ tự ràng buộc đi từ trên xuống thì vải không giãn.
- Vải không có va chạm với chính nó nên sau khi rối thì kẹt nếp. Một lực rất nhẹ kéo về dáng phẳng lúc không ai cầm là đủ gỡ, mắt không nhận ra.
- Thứ treo trên dây mà dây chạy nhanh thì hất tung. Giới hạn cả tốc độ lẫn gia tốc của dây khi bấm nút, chỉ để lò xo khi người dùng tự vẩy.
- Vòng lặp chạy hàng chục nghìn lần mỗi khung hình: đừng gán kiểu `const [a, b] = [...]`. Đổi sang từng `const` riêng thì nhanh gấp đôi.
- Hiệu ứng WebGL thay ảnh thật: giữ `<img>` trong trang (trong suốt) cho trình đọc màn hình, link và chuột phải; chỉ đổi sang canvas khi mọi ảnh trong tầm mắt đã lên hình, không thì loé trắng.
- Ảnh `loading="lazy"` nằm trong khung `overflow: hidden` thì không tải cho tới lúc trượt vào. Khung đã hiện thì đổi các ảnh còn lại sang `eager`.
- Test: `getByRole` tính cả phần tử `inert`; `tune` thay toàn bộ props nên phải gửi lại đủ; chạm giả lập phải nhả tay trước khi thử lại; vị trí trên màn hình thì đo từ khung của component, đừng viết số cứng.

## Từ lô 27

- Vật 3D luồn qua chữ thật: hai canvas kẹp chữ ở giữa (một sau, một trước), không cần biến chữ thành hình. Điểm xuyên đặt đúng khe giữa hai chữ cái, đo bằng `Range.getBoundingClientRect()`. Lớp sau vẽ lấn thêm 2px, không thì hở một vệt trắng ở chỗ hai lớp gặp nhau.
- Bóng của một vật tự chồng lên mình: vẽ từng mảnh với blend `MAX`, không cộng dồn, nên chỗ gấp không bị đen hơn.
- Ý tưởng hình khối thì dựng thử bằng một file HTML tĩnh trước. Sửa đường cong mười lần ở đó nhanh hơn sửa trong component.
- WebGL phải tự đo tốc độ vài khung đầu (`registry/lib/shader.ts` làm sẵn). Máy yếu thì đứng yên ở một hình đẹp, chỉ chạy khi có người chạm. Ngưỡng "khung chậm" phải trên 0,04 giây, không thì máy bình thường đang bận cũng bị coi là yếu.
- Mô phỏng khi khung hình thưa: bước theo giờ thật và cho đuổi kịp tới khoảng 0,3 giây. Bước cố định mỗi khung thì ở máy chậm mọi thứ chạy như quay chậm.
- Cú hất tay: vận tốc tính trên quãng đường 0,1 giây cuối, không lấy hai sự kiện cuối cùng (chúng có thể cách nhau 1ms). Test cũng phải hất dứt khoát, đi hai bước dài.
- `position: sticky` theo cấp (như mục trong cây) chỉ đúng khi DOM lồng đúng cấp: con dính trong khung của cha thì cha đi, con cũng đi.
- Khung gập bằng `grid-template-rows: 0fr` thì bên trong dùng `min-h-0 overflow-clip`. Với `overflow-hidden`, trình duyệt vẫn cuộn nó khi tìm chữ hoặc khi focus nhảy vào.
- `useDeferredValue` cho ô tìm: người gõ nhanh rồi bấm Enter thì danh sách còn là của chữ cũ. Lúc bấm Enter phải tính lại từ chữ đang có.
- So hai bản code: tìm mảng lớn giống nhau trước rồi mới so từng dòng. So thẳng từng dòng thì đoạn dời chỗ bị báo là xoá một nơi, thêm một nơi.
- In từ theme tối: nền giấy vẫn trắng nhưng biến màu vẫn là bản tối. Ghi đè cả `--background` và `--card-foreground` ở `print:`, không chỉ đổi `bg`.
- Tờ giấy xé: mảnh rời quay quanh góc còn dính, không quay quanh tâm.
- Một trang chỉ dùng một múi giờ, kể cả component con. Thiếu một chỗ là cùng một sự cố mà hai nơi ghi hai giờ.
- Tiêu đề đổi nội dung khi có tin mới thì giữ chỗ đúng số dòng, không thì cả trang nhảy đúng lúc người ta đang đọc.
- `tabular-nums` của Mona Sans đổi hẳn dáng số 1 và số 0 (0 có gạch chéo). Dùng cho cột số, đừng dùng cho số lớn.
- La bàn trên điện thoại: chữ cong quanh vành thì đọc được ở mọi góc xoay, chữ thẳng thì lộn ngược. Góc kim phải chuẩn hoá để đi đường ngắn, không thì từ 350 độ sang 10 độ nó quay nguyên một vòng.
- `z-index: -1` bên trong thẻ có nền thì chui ra sau cả thẻ đó. Thêm `isolate` ở thẻ.
- Tailwind v4: `in-data-[...]:` yếu hơn `group-hover:`, cần `!` nếu muốn thắng. `::after` có viền phải tự đặt `after:border-border`.
- Component chỉ dùng JavaScript tới ES2023. `Map.groupBy` chạy trên máy mình nhưng gãy ở dự án của người khác.
- `tune` của trang thử không gửi được hàm. Muốn test đổi thời gian giả của demo thì ghi đè `window.setTimeout` trước khi trang chạy.
- Server dev cũ còn sót thì trả lại bản cũ, và mọi ảnh chụp đều sai mà không báo gì. Ghi pid thật lúc bật, và báo khi cổng đã có người dùng.

## Từ lô 28

- `setState((cũ) => ...)` chạy trễ. Đọc `ref.current` bên trong hàm đó là đọc giá trị sau khi đã đổi, nên Undo không về được bước trước. Đọc ra biến trước, rồi mới đưa vào.
- Máy không có card đồ hoạ vẽ WebGL bằng CPU: nhận ra qua tên card (`WEBGL_debug_renderer_info` có "swiftshader" hay "llvmpipe") rồi đứng yên. Đứng yên vẫn phải cho thấy kết quả của thao tác: thả mồi thì nhảy thẳng tới lúc cá đang ăn.
- Chữ trên nền chuyển động: đo tương phản bằng test ở lúc xấu nhất (con cá to nhất đang nằm dưới chữ), không đo ở một ảnh đẹp. Vật thể nhìn trước đường đi 0,3 giây thì kịp tránh chữ.
- Hình vẽ bằng dải lưới dọc sống lưng (cá, vải) tự gấp khi uốn gắt: giới hạn góc ở từng khớp, và cho dải hẹp dần về đuôi.
- Demo ngoài nhóm `pages` không dùng `<main>`: khung xem trước đã là `<main>`, axe báo hai mốc chính. `check:rules` giờ chặn từ lúc commit. Món mới thì chạy `components.spec` cho nó trước khi push.
- `generate` lỗi thì server dev không bật, và ảnh trên đĩa vẫn là ảnh cũ. Nhìn dòng `generate` trước khi nhìn ảnh.
- Tailwind v4: `translate-[a_b]` với hai giá trị không chạy, mỗi trục nhận cả cặp. Đặt thẳng `style={{ translate: "x y" }}`.
- ESLint không cho gọi `performance.now()` lúc render, kể cả trong hàm truyền xuống. Trong hàm xử lý sự kiện dùng `event.timeStamp`.
- Chrome bắn `pointerenter` cho phần tử vừa hiện ra dưới con trỏ đứng yên. "Rê để xem trước" phải nghe `pointermove`, và chờ chừng 80ms để trang không nhấp nháy khi con trỏ lướt qua.
- Kéo rồi thả vẫn sinh ra `click`. Nút nằm trong vật kéo được phải phân biệt hai việc này.
- Thẻ chữ kéo được bằng chuột thì cần `select-none`, không thì chữ bị bôi đen theo tay.
- Lớp nổi trong Portal không thừa kế `dir`: đọc `getComputedStyle(nút).direction` lúc mở.
- `Intl.DisplayNames` cho tên của mọi ngôn ngữ bằng mọi ngôn ngữ: ô tìm ngôn ngữ nhận cả "German", "Deutsch" lẫn "Tiếng Đức" mà không cần bảng dịch.
- Điền ô nhập trước khi React sẵn sàng rồi điền lại đúng chữ đó thì không có sự kiện nào. Trong `toPass` phải xoá trắng trước.
- Hai thứ trùng giờ, trùng chỗ thì đổi nút thành "đổi chỗ" và cho hoàn tác. Không có thông báo lỗi nào tốt bằng việc lỗi không xảy ra được.
- Trong danh sách gợi ý, món vừa bị từ chối thì ở nguyên chỗ và mờ đi. Dời nó xuống cuối là nút khác nhảy vào dưới con trỏ đúng lúc người ta bấm.
- Trên điện thoại, chỗ bấm và chỗ thấy kết quả phải nằm trong cùng một màn hình. Bố cục hai cột trên máy tính xếp dọc lại thì hay tách hai thứ đó ra xa nhau.
- Lịch theo giờ bằng CSS grid: mỗi hàng 15 phút với `minmax(cao, auto)` thì chữ dài làm hàng cao lên và vạch giờ bên cạnh dời theo, không cần đo. Giờ sau nửa đêm viết 24,5 thay vì 0,5 để phép so sánh vẫn đúng.

## Từ lô 31

- Thả chuột là một lần đo nữa, không phải dùng lại lần đo trước. Kéo thả tính theo từng khung hình mà nhả tay ngay sau khi di chuyển thì dữ liệu cũ hơn tay một khung, rơi nhầm chỗ (Fill Down, Then What). Lúc `pointerup` thì lấy toạ độ và phím Alt từ chính sự kiện đó, tính lại rồi mới thả.
- Chuyển động đếm theo số khung hình thì màn 120Hz chạy nhanh gấp đôi, máy yếu thì lê từng bước. Đếm theo giờ thật: dồn phần thời gian còn nợ rồi chạy đủ số bước cố định, có trần để quay lại tab không phải chạy bù cả phút. `SLOW=1` lộ ra ngay.
- Chỗ dừng của một chuyển động phải gán đúng bằng đích. Dừng khi "gần tới" thì thẻ nằm ở 375,9px và chữ hơi nhoè.
- Vùng bấm ở mép phải hẹp hơn lề chữ. Mép lật trang rộng 14% một trang trong khi lề chỉ 11%, nên chữ đầu dòng không bôi được và link ở đó không bấm được.
- `setPointerCapture` làm cú `click` rơi vào khung cha, không phải vào thứ vừa bấm. Cần cả kéo lẫn bấm thì nghe `pointermove` và `pointerup` trên `window`.
- Thứ kéo được nằm sát mép phải trên điện thoại thì để `touch-pan-y`: ngón tay đi dọc vẫn cuộn trang, đi ngang mới là kéo.
- Đang kéo thì giữ nguyên cấu trúc DOM, chỉ đổi vị trí. Dời hẳn phần tử sang nhánh khác giữa chừng là mất con trỏ và mất focus.
- Đồ vật do JavaScript đặt vị trí thì ẩn cho tới lần vẽ đầu, không thì chớp một khung ở góc trên bên trái.
- Dây vẽ bằng màu trong suốt mà chồng lên nhau thì chỗ chồng đậm hơn. Pha sẵn màu đặc bằng `color-mix`.
- Khung cuộn ngang nằm trong grid đẩy rộng cả trang trên điện thoại. `w-0 min-w-full` là đủ. Góc kéo của ô cuối cùng nới vùng cuộn thêm vài pixel: `overflow-clip` ở lớp trong.
- `text-muted-foreground` trên `bg-muted` chỉ đạt 4,34:1. Nền trộn một nửa muted với background thì qua 4,5.
- Khung xem trên trang component ở màn 1280×720 chỉ có 824×518, nên bố cục đẹp nhất phải chạy từ `@2xl` (672px) trở xuống, không đợi tới `@4xl`. Chụp trang thật ở cỡ đó trước khi coi là xong: Page Turner đo theo chiều cao cho hai trang, khung thấp hơn thì rớt xuống một trang cao 913px, bị cắt mất nửa. Thứ có tỉ lệ cố định thì mỗi bố cục có công thức bề rộng riêng, tính cả hàng nút ở dưới.
- Trang xem lại cho Linh cũng là một lần soát: khung ở đó cao 566px, và lỗi trên lộ ra ngay khi chụp tám món trong khung.
- Câu chữ lớn có `<select>` vô hình phủ lên thì thẻ bọc phải là `block` hoặc `inline-flex`. Để `inline`, lúc câu xuống dòng thì khung của `absolute inset-0` chỉ còn từ đầu dòng một tới cuối dòng hai: Every Other Tuesday trên điện thoại bấm được đúng 23px quanh mũi tên, mà test ở khổ rộng không thấy. Test bằng `elementFromPoint` ở hai đầu từng dòng chữ, ở cả khổ hẹp.
- Icon theo sau một câu có thể xuống dòng: cho nó đứng trong `padding-right` của câu, margin âm để tổng bề rộng bằng 0. Không cần tách chữ cuối ra thẻ riêng, và đúng với cả tiếng không có dấu cách.
- Ảnh soát bản thật phải nhìn từng tấm ở khổ 375, không chỉ đếm lỗi: script báo tám trang đều không tràn, không lỗi, mà mắt thấy ngay mũi tên đứng lẻ một dòng.
- Tên ứng dụng hay tên bước là chữ của người dùng: thử một từ dài 58 ký tự không có khoảng trắng. `wrap-anywhere` cho nó xuống dòng, không có thì tràn 78px ở 375.
- Lịch lặp phải đối chiếu với thư viện khác, bằng vài nghìn luật ngẫu nhiên. Cách đó lộ ra `COUNT` tính dư những ngày bị bỏ nằm sau lần cuối. Gói `rrule` trên npm không đọc được `DTSTART;VALUE=DATE` mà âm thầm lấy hôm nay làm ngày đầu: phải bỏ `;VALUE=DATE` trước khi đưa vào.
- Núm chỉnh có nghĩa thì ghi nghĩa. "Week starts on: 0, 1, 6" không ai đoán ra, "Sunday, Monday, Saturday" thì khỏi đoán. Núm `select` nhận `labels` đi kèm giá trị là số.
- Animation nào cũng phải có `motion-safe:`, kể cả vòng sáng nhỏ ở lỗ cắm. Test chung "giảm chuyển động thì đứng yên" bắt được, nhìn bằng mắt thì không.
- Test kéo thả phải chờ thẻ về hẳn chỗ rồi mới đo toạ độ cho lần kéo sau, và đừng đo đích sau khi đã nhấc: mọi thứ ở dưới đã dồn lên.

## Từ khu Shaders

- Lỗi chỉ hiện ở một số cỡ khung thì ảnh chụp một cỡ không bao giờ thấy. Hiệu ứng nào đọc màu ở mép ảnh phải thử nhiều cỡ; đếm điểm ảnh trống trên nền hồng nhanh và chắc hơn nhìn bằng mắt.
- Turbopack không tỉa được `import("shaders/react")` viết thẳng trong `lazy`: cả engine nặng gấp nhiều lần. Phải có một file nhỏ `import` tĩnh đúng thứ cần, rồi `lazy` cái file nhỏ đó.
- Ảnh tĩnh chỉ được gỡ khi thứ thay nó đã vẽ xong, không gỡ theo đồng hồ. Mốc "6 giây là chắc chạy rồi" từng làm người dùng mạng chậm nhìn khung trống 3 giây. Thử bằng cách giữ riêng file engine lại, không cần làm chậm cả trang.
- Đoạn Usage phải dán thử vào một dự án trống rồi nhìn, không chỉ build. Build đạt, kiểu đúng, nhưng 90 shader trỏ tới `/your-photo.jpg` nên người dùng chỉ thấy khung trắng.
- Ảnh không `loading="lazy"` mà dựng ở server component thì React gửi kèm lệnh tải trước; link được tải trước nên trang nào có link tới đó cũng tải ảnh theo, và console báo "preloaded but not used". Ảnh đầu trang thì dựng ở client component (`components/site/eager-image.tsx`). Chỉ thấy trên bản build, bản dev không tải trước link.
- Hỏi `navigator.gpu.requestAdapter()` trước khi tải engine (`components/site/use-gpu.ts`). Có `navigator.gpu` chưa chắc chạy được, và tải 300 KB chỉ để biết là không vẽ được thì kéo trang shader trên điện thoại từ 95 điểm Lighthouse xuống 80.
- Engine shaders 5.2.0 không cho mọi số chuyển động. Số nào nhận chuyển động thì lúc dựng chương trình engine coi nó bằng giá trị mặc định; hiệu ứng nào hỏi "có khác lúc tắt không" ở bước đó (Hue Shift, Saturation, Exposure, Glass blur...) sẽ bị bỏ hẳn, và không có đường vòng nào bằng API công khai. Bảng `UNMOVED` trong `scripts/shaders.mjs` ghi các số đó.
- Muốn biết một số có nhận chuyển động không thì cho nó chạy từ v tới đúng v: hình phải trùng khít với khi đặt yên ở v. Nhìn "hình có nhúc nhích" thì sót: đo kiểu này cho cả 1.143 số mới lòi ra Trails của Particle Flow và Octaves của Surface 3D, hai nút đã lên website mà không có tác dụng. Nâng gói thì đo lại.
- Engine dùng chung chương trình đã dịch cho mọi khung trên trang, và khoá dùng chung không có kiểu hình. Hai khung giống nhau mà khác `shape.type` thì khung sau vẽ hình của khung trước; đổi kiểu lúc đang chạy thì chỉ đổi cỡ. Phải truyền kèm `shapeType`: Shader Stage tự làm việc này cho mọi lớp, nên đừng dựng `<Shader>` ngoài Shader Stage.
- Test "đổi thông số thì hình phải đổi" để lọt lỗi trên, vì hình vẫn đổi, chỉ là đổi sai. Phải so với bản mở thẳng ở thông số đó, và đặt `speed` về 0 để hai lần đứng yên trùng nhau từng điểm.
- Cũng bản đó: chữ vẽ trong shader viết tay (`text()` của `shaders/std`) không nghe `textTransform` và `textAlign`, nên nhóm Starters không đưa hai thông số này ra (`UNREAD` trong `scripts/shaders.mjs`). Shader Text của gói thì vẫn nghe.
- Tốc độ mà cho chuyển động thì hình nhảy loạn, vì engine nhân nó thẳng với đồng hồ (bảng `JUMPY`). Muốn nhanh chậm thì chỉnh số giây của chuyển động.
- Trong Mixer, hiệu ứng ở chế độ `normal` thay hết phần dưới nó. Bị mask thì phải là `normal-oklab`, nếu không phần ngoài mask thành trống. Lớp làm mask cần `id` chỉ gồm chữ và số, để `visible={false}` vẫn che được. Lớp vẽ kín khung thì không có "bên trong", nên mask theo độ sáng.
- Trong một địa chỉ hay một bảng chỉnh, số đang chạy và số đứng yên là hai kiểu dữ liệu khác nhau. Tắt chuyển động phải trả về đúng số trước đó; không có số trước thì lấy chính giữa, trừ khi chính giữa là 0 và hiệu ứng biến mất.
- `convert` của ImageMagick 6 bỏ qua `-quality` với webp mà không báo. Nén webp thì dùng `sharp` (có sẵn nhờ Next).
- WebGPU chạy được trên máy không có card đồ hoạ nhờ các cờ trong `scripts/gpu.mjs`, nhưng chậm và ăn hết CPU: test shader đứng riêng một `project` của Playwright, và một máy riêng trên CI.
- Kiểm tra màu thì đo: vẽ một mảng một màu rồi đọc mã của điểm ảnh. Test đếm số màu đã lộ ra Solid Color không phải màu mình chọn, trong khi nhìn 201 ảnh bằng mắt thì không ai thấy.
- Engine shader tự dừng khi khung của nó ra khỏi màn hình. Muốn giữ yên một hình thì dời cái khung ra ngoài, còn canvas bên trong ở lại.
- Code tô sáng cả khối thì phần thụt đầu dòng thành mảng đen. Tô từng dòng, bỏ khoảng trắng đầu dòng.
- File chưa commit thì không dùng `git checkout` để thử lại bản cũ: mất luôn phần đang viết. Commit trước, rồi muốn thử gì thì thử.
- Vặn thử từng núm bằng máy: đặt núm ở hai đầu, chụp hai ảnh, ảnh giống nhau là núm chết. Phần lớn núm chết chỉ là phụ thuộc núm khác (màu viền khi viền bằng 0) nên ẩn đi là đúng, không phải xoá.
- Engine shader ngủ khi hình không đổi: đọc canvas lúc đó chỉ ra ảnh trống. Muốn lưu PNG phải làm nó vẽ lại một khung, ví dụ đổi opacity từ 0,99999 sang 0,99998. Đổi từ đúng 1 thì không được, vì nó phải dựng lại cả pipeline.
- Đổi màu chữ trong khung code (`data-tuned`) phải soát lại ở nền tối: quy tắc `.dark .shiki span` mạnh hơn nên chữ thành trắng trên nền gần trắng, và lỗi này đã lên bản thật. axe chỉ bắt được khi test có chỉnh thử một thông số.
- Test WebGPU trên CI cần đủ hai cờ vẽ bằng CPU (`--use-vulkan=swiftshader` và `--use-angle=swiftshader`), thiếu một cờ là khung trống mà không báo lỗi. Mở vài trang shader cùng lúc thì trang đầu giành hết máy, trang sau đứng chờ: chụp xong trang nào đóng trang đó.
- Danh sách mẫu viết bằng tay (`data/mixes.json`) mà sai tên thì trang lặng lẽ bỏ qua. `npm run generate` soát tên lớp, thông số và ảnh của từng chồng.
- `node` 22 chạy thẳng file TypeScript, chỉ thiếu đuôi file và kiểu của JSON. `registerHooks` thêm vài dòng là script dùng lại được hàm của website (`scripts/ts.mjs`), khỏi viết bản thứ hai.
- Test chờ bằng một câu mà trang vốn đã có sẵn thì coi như không chờ. `lend-an-ear` chờ "Marta and Jonah are here", đúng lúc chiều ngày thường thì giờ thật cũng ra câu đó, nên CI đỏ theo giờ trong ngày. Chờ thứ chỉ có sau khi trang nhận dữ liệu thử.
- Test lúc đỏ lúc xanh hay chỉ ra lỗi thật ở máy chậm: `fresh-catch` tính "đã kéo đủ xa" theo lúc phao chạm nước, nên ai kéo nhanh rồi thả ngay thì bị bỏ qua. Việc có xảy ra hay không phải tính theo tay người, còn chuyển động chỉ kể lại.
- Đổi giá trị ô chữ rồi bôi đen hay đặt lại con trỏ: `flushSync` rồi làm ngay trong lúc nhận phím. Chờ `requestAnimationFrame` thì phím kế tiếp có thể tới trước, và ký tự đó bị xoá (Fine Tune gõ `+8` thành `8`). Trọn bộ test chạy lúc máy bận mới lộ ra; test giờ đọc vùng chọn ngay trong cùng một nhịp nên máy nào cũng bắt được.
- Trọn bộ test phải chạy lại sau khi đổi giao diện, dù từng phần đã chạy riêng: hai bài cũ còn chờ một tay nắm ở thông số giờ đã có hai, và bấm mở một nhóm giờ đã mở sẵn.
- `scrollWidth` không thấy được phần tràn khi trang có `overflow-x: clip`: đầu trang đẩy nút sáng tối ra ngoài màn hình ở 360px và iPad dọc mà test vẫn xanh. Phải tìm từng chữ, từng nút nằm ngoài mép (`tests/site.spec.ts`), ở 320, 360, 768, 820 và 1024px chứ không chỉ 375. Thêm một link vào menu là phải đo lại.
- Đo tràn sau khi mọi thứ đã dựng xong, và so với `clientWidth`: đo ngay lúc trang vừa mở thì khung canvas chưa có, còn `innerWidth` ở chế độ giả lập điện thoại tự nới theo phần tràn nên hiệu luôn bằng 0.
- Ở máy xanh mà CI đỏ vì chữ: CI làm tròn bề rộng từng chữ (hinting), hàng menu rộng thêm 8px và tràn ở 360px. Test giờ luôn chạy với `--font-render-hinting=full`. Một hàng phải dư ít nhất chục px ở cỡ hẹp nhất, vì máy của người dùng cũng vẽ chữ khác nhau.
- Thứ gì chỉ biết sau khi trang đã mở (máy có WebGPU không) mà làm mất một hàng thì phần bên dưới nhảy lên đúng lúc ngón tay chạm vào. Cho lời nhắn thế đúng chỗ, cùng chiều cao. Test giả lập câu trả lời đến muộn, so vị trí trước và sau.
- Lúc React gỡ component, DOM mất trước rồi `useEffect` mới dọn. Khung hình nào chen vào giữa thì `getComputedStyle(...).color` trả về chuỗi rỗng, và `addColorStop("")` ném lỗi (First Snow, chỉ lộ ở máy chậm). Đọc màu hay kích thước trong vòng vẽ thì phải chịu được giá trị rỗng. Test chung giờ cho mọi khung hình rơi đúng vào lúc đó.
- CI xanh vẫn phải đọc dòng "flaky": bài chỉ đạt ở lần chạy lại thường là lỗi thật. Ba bài như vậy trong một lượt thì hai bài là lỗi sản phẩm (Mixer nhảy 56px, First Snow ném lỗi), một bài là test không chờ chuyển động xong (Give and Take).
- Engine shaders vẽ lớp nằm đúng chỗ gốc theo đường tắt, lớp đã dời theo đường khác, và đổi giữa hai đường thì dựng lại chương trình: hình khựng mỗi lần kéo ngang qua giữa, đúng lúc nó hút vào giữa. Lớp đang được cầm luôn lệch một phần triệu khung, nên chỉ khựng một lần lúc vừa nhấn xuống, khi chưa có gì di chuyển.
- Góc của gói shaders quay ngược chiều kim đồng hồ, còn CSS và SVG quay xuôi. Khung bao phải xoay `-turn`. Suy từ công thức thì dễ nhầm, vẽ một lớp màu đặc rồi so mép của nó với khung bao thì thấy ngay.
- Phủ một lớp lên iframe thì trang trong iframe hết nghe được con trỏ. Khung bao gửi lại vị trí con trỏ vào trong, và dán nhãn riêng để con trỏ giả đi dạo (lúc không ai rê chuột) biết mà nhường.
- `onReady` của engine shaders bắn sau khung hình đầu, kể cả khi mã shader hỏng; lời báo lỗi có khi tới sau 600 ms. Muốn biết một bản sửa có chạy hay không thì phải chờ thêm, và chạy lại lần hai với tên khác trước khi tin (`components/site/live-demo.tsx`).
- Người dùng gõ dở `for` hay `while` là có vòng lặp vô tận, và card đồ hoạ treo cả trình duyệt chứ không riêng trang này. Soát vòng lặp trước khi đưa mã cho card, không trông vào việc nó tự thoát.
- Phần chỉ vài trang cần thì để ở file riêng và gọi bằng `next/dynamic`. Hai cửa vào nằm chung một file (`ShaderBench` và `StarterBench`) thì 201 trang không có ô sửa code vẫn tải cả phần sửa code; tách ra thì mỗi trang bớt 5,5 KB. Cân bằng cách cộng mọi `<script src>` trong HTML đã dựng, so với bản đang chạy thật.
- Khung xem gửi về hai tin riêng: mã chạy được, rồi hình hiện ra, cách nhau tới 0,9 giây ở món nặng. Chữ trên trang phải chờ đủ cả hai, không thì nó nói "đang chạy" trong lúc người xem vẫn thấy ảnh chờ của bản gốc. Lỗi này chỉ lộ khi đặt ảnh chụp ở dự án thật cạnh ảnh chụp trên trang.
- Kéo bằng ngón tay rồi nhấc lên lúc ngón còn đang lướt: Chromium coi đó là cú vuốt còn đà, kể cả khi phần tử có `touch-action: none`, và nuốt cú chạm tiếp theo trong khoảng 0,2 giây để "dừng đà". Trang nhận đủ `pointerdown`, `pointerup` mà không có `click`, nên nút không chạy. Chặn `touchmove` (`preventDefault`, `passive: false`) trên phần tử kéo là hết (`components/site/layer-box.tsx`). Lộ ra nhờ một dòng "flaky" ở lượt CI vẫn xanh: đọc dòng đó, đừng bỏ qua.
- "Đủ 100%" của một gói không phải là đủ số shader và đủ thông số. Gói còn có những tính năng chung cho mọi lớp (đi theo lớp khác, nhóm, khung lớp, đơn vị đo, tone mapping), chỉ ghi trong kiểu dữ liệu, README, CHANGELOG và các cờ trong `ui` của thông số. Đối chiếu cả những chỗ đó rồi mới được nói là đủ; lần đầu trả lời Linh đã sót bảy mục.
- Code cho người ta chép phải qua trình kiểm kiểu ở mọi cách chỉnh, không chỉ bản mặc định. 19 component ra đoạn Usage có hai thuộc tính trùng tên khi chỉnh đúng cái prop đã ghi sẵn, và lỗi này đã lên bản thật vì mọi test chỉ nhìn chữ. `tests/code.spec.ts` giờ dựng hơn 2.400 file ảo rồi cho TypeScript đọc một lượt, chưa tới nửa phút.
- Cũng nhờ bài đó: engine shaders đọc được `"40px"` ở 10 thông số mà kiểu của gói chỉ khai `number`. Code viết `{"40px" as never}` cho đúng kiểu, và bảng Props nói vì sao.
- Đo bằng pixel thì "bán kính" của gói là cả bề của hình: `radius="120px"` ra hình tròn rộng 120px. Giao diện ghi "px across", không ghi "radius, px". Vị trí tính bằng pixel là khoảng hở tới mép mà `origin` nêu.
- Light Leak, Line và Waveform khai là nhận pixel cho vị trí nhưng engine không quy đổi, hình bay ra ngoài. Đo bằng ảnh từng thông số rồi mới mở nút, đừng tin phần khai.
- Trong 672 số mà gói khai là đi theo lớp khác được, 55 số không đổi gì (`UNMAPPED`), và số nằm trong hình khối (`shape`) thì không nhận. Hai lớp trỏ vòng vào nhau là engine ném lỗi, nên danh sách lớp nguồn phải bỏ những lớp đang cần tới lớp này (`canRead` trong `lib/ties.ts`).
- Trong cùng một gói, `boundingBox.rotation` quay xuôi chiều kim đồng hồ còn `transform.rotation` quay ngược. Người dùng chỉ thấy một núm Rotation, script tự đổi dấu.
- File 3D sai (nén Draco, tách nhiều file, quá 2 triệu tam giác) thì engine chỉ để khung trống. Đọc phần đầu của file ngay trong trình duyệt là biết trước và nói được cách xuất lại (`lib/model-file.ts`).
- Trang xem trần `/preview/shader` chỉ nghe lệnh từ trang ngoài, `/preview/mix` thì đọc địa chỉ. Test đo màu một thông số nên mở `/preview/mix?mix=<id>&1.<thông số>=...`: nhanh và không phụ thuộc giao diện.
- Địa chỉ trang viết trễ tối đa 0,35 giây để kéo núm không bị khựng. Test tải lại trang hay mở link ở tab khác thì phải chờ địa chỉ viết xong đã.
- Component đo lại bố cục khi font chữ tới trễ hay khi đổi cỡ cửa sổ thì chỉ được dời chỗ, không được dựng lại phần người dùng đã đổi. First Snow trải lại 45% tuyết ngay trên cái nút vừa phủi sạch, chỉ lộ khi máy bận nên font tới sau cú bấm. Thử bằng cách giữ file font lại vài giây, hoặc bấm trước rồi mới đổi cỡ cửa sổ.
- Ví dụ trong `llms.txt` là thứ AI chép nguyên xi, nên phải chạy qua đúng hàm đọc địa chỉ và hàm viết code của trang (`tests/seo.spec.ts`), không chỉ đọc lại bằng mắt.
- Danh sách lựa chọn của engine (kiểu trộn, tone mapping, chỗ neo...) thì để test đọc thẳng từ kiểu dữ liệu của gói đang cài rồi so (`tests/code.spec.ts`). Đếm tay thì sót: Mixer từng thiếu hai kiểu trộn OKLab và OKLCH.
- Một núm có tác dụng ở chỗ này có thể chết ở chỗ khác: ba núm xoay của quả cầu chỉ thấy được khi vật liệu có vân (12 trong 24), và Plastic thì tuỳ có nếp nhăn hay không. Quét núm chết phải quét theo cặp hình và vật liệu, rồi để `SMOOTH` trong `scripts/shaders.mjs` tự giấu núm.
- Quét núm chết thì cũng phải quét chiều ngược lại: thứ engine làm được mà trang không có nút. Số của khối 3D có sẵn phần cho tự chạy từ PR 11, nhưng nút bị giấu nhầm vì mục Shape chỉ có một núm kiểu hình; lộ ra khi nhìn ảnh. Cách soát: tính từ bảng thông số xem trang nào phải có bao nhiêu nút, rồi đếm nút trên cả 216 trang.
- Khung xem trả lời "bản của bạn đang chạy" trong khi code hỏng, chỉ khi máy quá tải: hình đầu tiên tới trước lời báo lỗi của engine. Đợi lâu thêm không phải cách sửa. Hỏi thẳng card đồ hoạ từng đoạn chương trình (`getCompilationInfo` của mỗi module tạo ra từ lúc đó) thì không phụ thuộc máy nhanh hay chậm (`components/site/live-demo.tsx`). Đo lại: 137 lượt ở ba mức tải, không lượt nào báo sai.
- Trình biên dịch chỉ vào chỗ nó bắt đầu không hiểu, thường là dòng sau chỗ sai: thiếu `;` thì nó chỉ vào dấu `}` ở dưới. Câu báo phải lùi về dòng người ta vừa gõ, và chỉ có nút sửa giúp khi có đúng một cách sửa (`lib/live-trouble.ts`). Mọi câu trong bảng đều ghi lại từ trình biên dịch thật của Chrome, không viết theo trí nhớ. Safari và Firefox dùng trình biên dịch khác, câu khác, nên ở đó người dùng thấy câu gốc và không có nút.
- Bài test chờ "hình chỉ còn một màu" thì khung trắng lúc chưa vẽ gì cũng đạt, nên nửa số lượt chạy lúc máy bận bị đỏ. Chờ hai lần đo liền nhau ra cùng một màu, và màu đó không phải màu của khung trống.
- Trên điện thoại, tay nắm nằm trên hình không được chặn cuộn trang: chỉ chỗ có tay nắm mới giữ ngón tay, chỗ khác vuốt là trang cuộn. Khung xem ở đầu trang chiếm gần nửa màn hình, chặn cả khung là người ta kẹt lại ở đó.
- Chụp hình từ khung WebGPU thì đọc ở cuối khung hình (gọi `ResizeObserver` trong `requestAnimationFrame`, `components/site/mix-preview.tsx`): đọc ngay trong `requestAnimationFrame` thì tuỳ lúc sẽ đến trước engine và chỉ thấy khung trống. Việc nào có thể không ra kết quả thì nút bấm phải nói ra: nút lưu PNG từng chờ 5 giây rồi im lặng bỏ cuộc trên máy đang bận.
- `opacity-0` vẫn nhận cú chạm. Nhãn trang trí lúc ẩn phải có `pointer-events-none`, không thì nó chắn thứ nằm dưới mà nhìn ảnh không ai thấy. Bài test chung trong `components.spec.ts` dò việc này ở khổ điện thoại.
- Khung xem trên laptop chỉ khoảng 824x518. Bố cục hai cột đặt mốc 48rem thì ở đó còn một cột và phần chính rơi xuống dưới mép; mốc 42rem thì vừa.
