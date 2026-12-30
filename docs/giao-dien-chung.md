# Giao diện dùng chung

## Bảng màu

| Màu | Mã | Dùng cho |
| --- | --- | --- |
| Xanh ngọc | `#21A691` | Màu chính: nút Phát, tab thuật toán đang chọn, tab Python, trạng thái đổi chỗ / cập nhật / tìm thấy |
| Xanh chanh | `#87DF2C` | Điểm nhấn: nút Đăng nhập, gạch chân mục đang xem, tab Mã giả, dòng code đang chạy |
| Xanh rêu đậm | `#27403E` | Thanh điều hướng, chân trang, khung code, nút Tới |
| Xám | `#B4B4B2` | Viền ô chưa xét, trạng thái đã cố định |
| Trắng | `#FFFFFF` | Nền vùng đọc |

Tất cả màu khai báo bằng biến ở đầu `css/giao-dien.css`. Muốn đổi màu thì chỉ sửa phần biến, không sửa từng chỗ.

## Màu trạng thái mô phỏng

| Trạng thái | Biến nền / viền | Màu |
| --- | --- | --- |
| Chưa xét | `--st-idle` / `--st-idle-b` | Trắng xám, viền xám |
| Đang xét, so sánh | `--st-cmp` / `--st-cmp-b` | Vàng cam |
| Đổi chỗ, cập nhật, tìm thấy | `--st-swap` / `--st-swap-b` | Xanh ngọc |
| Đã cố định | `--st-done` / `--st-done-b` | Xám nhạt |
| Đường đi tìm được (mê cung) | `--st-way` / `--st-way-b` | Xanh chanh |

Tường mê cung dùng biến `--st-wall`.

`engine/render-array.js`, `engine/robot.js` và `engine/robot-khoi.js` đọc thẳng các biến này, nên đổi màu ở CSS là hình mô phỏng đổi theo.

## Chế độ sáng / tối

- Mặc định theo cài đặt của máy.
- Nút mặt trăng / mặt trời trên thanh điều hướng gắn `data-theme="dark"` hoặc `"light"` lên thẻ `<html>`, và lưu lựa chọn vào `localStorage` (khoá `theme`).
- Mỗi chế độ có bộ biến màu riêng trong `css/giao-dien.css`.

## Thanh điều hướng và chân trang: `engine/khung.js`

Mọi trang dùng chung một thanh điều hướng (logo, Trang chủ, Cách học, Lộ trình, nút sáng/tối, Đăng nhập) và một chân trang.

Trang bài học: `engine/lesson.js` tự gọi khung, chỉ cần nạp `khung.js` trước `lesson.js`:

```html
<link rel="stylesheet" href="../../css/giao-dien.css">
...
<script src="../../engine/khung.js"></script>
<script src="../../engine/player.js"></script>
<script src="../../engine/render-array.js"></script>
<script src="../../engine/lesson.js"></script>
```

Muốn vẽ bằng robot thì nạp thêm `engine/robot.js` trước `lesson.js`. Bài 4 đến 9 nạp thêm `engine/robot-khoi.js` ngay sau `robot.js` và truyền `render: RenderKhoi` cho `Lesson.mount`.

Trang khác (ví dụ trang giáo viên) tự gọi:

```js
Khung.mount({
  root: "../",                 // đường từ trang đó về gốc repo
  active: "lo-trinh",          // mục sáng trên thanh: "trang-chu" | "cach-hoc" | "lo-trinh"
  actions: [{ id: "btnXuat", label: "Xuất báo cáo" }]   // nút riêng của trang (không bắt buộc)
});
```

- `Khung.toast("...")` hiện một thông báo nhỏ ở cuối màn hình.
- `Khung.isDark()` cho biết đang ở chế độ tối hay không.
- Khi đổi sáng/tối, khung phát sự kiện `khung:theme` trên `window`. Trang có vẽ canvas thì nghe sự kiện này để vẽ lại.

## Nút điều khiển mô phỏng

| Nút | Màu |
| --- | --- |
| Làm lại | Nền xanh chanh nhạt |
| Lùi | Nền xám nhạt |
| Phát / Dừng | Xanh ngọc, chữ trắng |
| Tới | Xanh rêu đậm, chữ trắng |
