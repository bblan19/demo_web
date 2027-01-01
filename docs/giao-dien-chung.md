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
| Ô nước đã tràn qua (BFS) | `--st-water` / `--st-water-b` | Xanh ngọc đậm |

Tường mê cung dùng biến `--st-wall`.

Mọi hình mô phỏng đọc thẳng các biến này, nên đổi màu ở CSS là hình đổi theo.

## Hình mô phỏng của từng bài

Mỗi bài có kiểu hình riêng cho hợp với thuật toán. Màu trạng thái, nút điều khiển, khung code và chú robot thì dùng chung.

| Bài | Hình | File |
| --- | --- | --- |
| Mảng | Robot bay dọc dãy ô, rọi đèn đọc từng số lên màn hình nền sáng; không ô nào bị dời | `modules/mang/ve.js` |
| Sắp xếp | Cần cẩu nhấc hai thùng đổi chỗ | `engine/robot.js` |
| Tìm kiếm | Hộp đóng nắp, xét tới hộp nào mới mở hộp đó | `modules/tim-kiem/ve.js` |
| Đệ quy | Giai thừa: khung lồng trong khung. Fibonacci: cây lời gọi mọc dần. Hà Nội: cần cẩu chuyển đĩa | `modules/de-quy/ve.js` |
| Chia để trị | Cây các khay: chia thì số rơi xuống hai khay ở dưới, trộn thì số nhỏ hơn bay lên lấp chỗ trống của khay trên | `modules/chia-de-tri/ve.js` |
| Cây nhị phân | Viên bi lăn xuống, nhỏ rẽ trái, lớn rẽ phải; khi duyệt thì robot đi theo cành | `modules/cay-nhi-phan/ve.js` |
| Đồ thị & Mê cung | BFS: nước loang từng vòng. DFS: robot thả dây, gặp ngõ cụt thì lần dây quay lại | `modules/do-thi/ve.js` |
| Ngăn xếp | Ống đựng chỉ hở miệng trên, cần cẩu chỉ với tới thùng trên cùng | `modules/ngan-xep/ve.js` |
| Hàng đợi | Hàng người chờ mua vé; mảng vòng vẽ thành vòng tròn | `modules/hang-doi/ve.js` |

`engine/hinh.js` lo phần chung của các file `ve.js`: chuyển động giữa hai bước, bảng màu, các nét vẽ hay dùng. Cách viết một hình mới ghi ở đầu file này. Muốn sửa hình của một bài thì chỉ sửa `ve.js` của bài đó, không ảnh hưởng bài khác.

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

Muốn vẽ bằng cần cẩu như bài Sắp xếp thì nạp thêm `engine/robot.js` trước `lesson.js`. Bài có hình riêng thì nạp lần lượt `engine/robot.js`, `engine/hinh.js`, `ve.js` rồi mới tới `lesson.js`, và truyền `render: HINH` cho `Lesson.mount`.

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

Hàng nút nằm ngay dưới hình, trên câu giải thích, để vừa bấm vừa thấy hình chạy. Màn hình hẹp thì bốn nút vẫn nằm một hàng, thanh tốc độ ở hàng dưới.

| Nút | Màu |
| --- | --- |
| Làm lại | Nền xanh chanh nhạt |
| Lùi | Nền xám nhạt |
| Phát / Dừng | Xanh ngọc, chữ trắng |
| Tới | Xanh rêu đậm, chữ trắng |
