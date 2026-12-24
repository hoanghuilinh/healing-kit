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
  "kind": "3D tilt card",
  "description": "Card that leans toward the pointer.",
  "category": "cards",
  "tags": ["hover", "3d"],
  "dependencies": [],
  "engine": "css",
  "status": "draft",
  "addedAt": "2027-01-05",
  "batch": 9,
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
- `tile`: bề rộng (px) vẽ demo trong ô lưới 4:3, mặc định 800. Component nhỏ để 480 đến 640.
- `source.id`: khoá trong `data/sources.json`. Tự nghĩ thì dùng `original`.

- `source.relation: "idea"`: nguồn mức `adapt` nhưng chỉ lấy ý tưởng, không lấy code. Cần từ 3 `changes`, không cần notice.

## Luật để script hiểu được

`npm run generate` sinh `registry.json`, `public/r/`, `components/ui/` (lối tắt trong repo) và `lib/generated/`. Không sửa tay các file đó. Script báo lỗi khi:

- `default` trong `controls` khác giá trị mặc định viết trong phần nhận props của component.
- `dependencies` khác các gói thật sự được import.
- Thẻ vừa có `ref` riêng vừa nhận `{...props}` mà không tách `ref` ra: người dùng truyền `ref` là component mất chỗ bám. Dùng `React.useImperativeHandle(ref, () => root.current!)`.
- Trong effect mà đọc `ref.current!` của phần tử DOM bên trong một hàm chạy sau (rAF, timer, observer): ESLint báo (`kit/late-ref`). Giữ phần tử vào một biến ở đầu effect.
- Đoạn Usage trỏ tới file nằm trong dự án của người dùng (`/your-photo.jpg`): họ dán vào chỉ thấy khung trống. Dùng ảnh mẫu trên mạng, ghi chú chỗ đặt ảnh của họ.
- Demo không có dạng `export default function XDemo(props: Partial<XProps>)` với đúng một `{...props}` trên component.

`kind` là tên người ta gõ vào Google khi cần loại này, viết thường trừ tên viết tắt, tối đa 34 ký tự. Component `stable` cần ảnh ở `public/og/`: chạy `npm run thumbs <slug>` rồi `npm run og <slug>`.

Component chỉ import `react`, `@/lib/utils`, gói npm, hoặc component khác của kho qua `@/components/ui/<slug>`. Component WebGL dùng `registry/lib/shader.ts`, script tự chèn nguyên văn vào cuối file để người dùng vẫn chỉ nhận một file. Ảnh trong demo lấy từ `public/art/` (tự vẽ bằng `scripts/make-art.mjs`); bản Usage để copy tự đổi sang link ảnh trên GitHub.

## Shader

Shader thuộc khu `/shaders`, không phải component thường: không viết tay file trong `registry/shaders/`.

1. Sửa bố cục, màu, lời giới thiệu ở `data/shaders/<nhóm>.mjs`. Lớp có `{...look}` là lớp mà núm chỉnh tác động lên. `idle`: núm không có tác dụng trong bố cục này; `labels`: đổi tên núm trùng tên. Bố cục được tự tách thành từng lớp cho Shader Mixer; chỗ nào không tách được (lớp lồng nhau, lớp phụ tự chạy) thì `generate` báo, và viết thêm một bố cục phẳng ở `mixer`.
2. `npm run generate`, rồi `node scripts/shader-shots.mjs <id>`, rồi `npm run generate` lần nữa (ảnh chờ nằm trong file), rồi `npm run og shader-<id>`.
3. `npm run test -- --project=shaders -g "<id>:"`.

Nhóm Starters thì mã shader nằm ngay trong file người dùng nhận về. Làm thêm một cái:

1. Viết `data/shaders/starters/<Tên>.ts`: một `defineShader` (`shaders/std`), `name` trùng tên file, mỗi thông số có `description` và `ui`. Vài dòng comment tiếng Anh nói ý chính và chỗ nên sửa trước. Dưới 80 dòng.
2. Thêm mục cùng tên ở `data/shaders/starters.mjs` (bố cục, lời giới thiệu; `origin` khi lấy từ một ví dụ có tên khác), rồi làm như ba bước trên.
3. Vệt đi theo con trỏ hay mực loang thì đặt `frames` trong `data/shaders/shots.json` thay cho `wait`: máy chụp vẽ bằng đồng hồ giả, từng khung 1/60 giây, nên vệt không gãy khúc.

Núm nào cũng tự có nút chuyển động nếu engine cho chạy. Bảng ngoại lệ nằm ở `UNMOVED`, `JUMPY` và `SMOOTH` (quả cầu không có vân thì không có núm xoay) trong `scripts/shaders.mjs`, vì sao thì xem `docs/bai-hoc.md`. Đi theo lớp khác và đo bằng pixel cũng vậy: núm tự có nút, ngoại lệ nằm ở `UNMAPPED`.

File 3D mẫu là `public/art/pear.glb`, dựng bằng `node scripts/make-pear.mjs`. Muốn thử một model khác thì thả nó lên khung hình, không cần đưa vào repo.

Bản mix mẫu ở `data/mixes.json`: `start` là dãy mẫu (cần ảnh: `node scripts/shader-shots.mjs mix-<id>`), `surprise` cho nút Surprise me. Dựng ngay trên `/shaders/mix` rồi chép phần sau dấu `?` của địa chỉ. Mask và chỗ đứng của lớp: `2.mask=1` (lớp 2 chỉ hiện trong lớp 1), `2.maskType`, `2.place=0.7+0.4`, `2.grow`, `2.turn`, `2.beyond`, `1.off=1` (lớp ẩn). Nhóm lớp: `2.in=1` (lớp 2 nằm sâu một bậc, tức là nằm trong lớp gần nhất phía trên nó mà chứa được lớp khác; sâu nhất bốn bậc), Group xếp hàng bằng `5.lines=row`, `5.apart=20` (px). Khung cho lớp: `2.room=part` với `2.wide`, `2.high` (phần của khung), hoặc `2.room=fixed` với `2.across`, `2.tall`, `2.pin`, `2.away`, `2.down` (px), `2.corners` là góc bo. Số đi theo lớp khác: `3.intensity=by+2+luminance+0+90`. Cả khung: `tone=aces`, `p3=1`.

Component trong kho muốn dùng shader thì bọc `ShaderStage` (`registry/kit/shader-stage`): có ảnh chờ, đứng yên khi giảm chuyển động, tắt khi ra khỏi màn hình, và không gửi số liệu đi đâu.

## Tự xem

- `node scripts/shots.mjs <thư mục ra> [slug...]`: 375 và 1280, sáng và tối. Thêm `--frames` để tách khung hình.
- `node scripts/act.mjs <ảnh ra> <slug> 'async (p, s) => {...}'`: chụp giữa lúc tương tác.
- `node scripts/pages.mjs <thư mục ra> tên=/đường-dẫn [--full]`: chụp trang website.
- `npm run test:install`: cài mọi component bằng shadcn CLI vào một dự án trống rồi build.

## Xong nghĩa là

**Dùng được**
- [ ] Dán vào dự án Next.js có shadcn là chạy, không cần sửa đường dẫn lạ
- [ ] Cài bằng `npx shadcn add` thành công ở một dự án trống
- [ ] Nhận `className`, `ref`; thông số có mặc định đẹp; có kiểu TypeScript
- [ ] Không giả định `window` khi render ở server
- [ ] Nằm trong một tab đang đóng (khung rộng 0) không vỡ, mở ra thì hiện đúng

**Đẹp và chắc**
- [ ] Sáng và tối, 375px và 1280px (không tràn từ 320px), nội dung dài gấp đôi, nội dung tiếng Việt có dấu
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
- [ ] WebGL: vẽ ít pixel nhất có thể (`density` của `createShader`), hình mịn hoặc hình hạt to thì vẽ nhỏ rồi phóng lên, có ảnh thay thế khi không có WebGL. Tự viết engine riêng thì cũng phải vẽ lần đầu ở hậu trường như helper (xem `loose-ink`)

**Nguồn**
- [ ] `source` đầy đủ, đúng mức license, có notice nếu lấy code
