# Checklist kiểm thử giao diện mới

Mở web trên GitHub Pages, bấm **Ctrl + F5** trước khi test. Mỗi dòng ghi **Đạt** hoặc **Lỗi**; lỗi thì mở một Issue trên GitHub (tiêu đề ngắn, kèm ảnh chụp màn hình, ghi rõ trình duyệt và thiết bị).

Thiết bị cần thử: máy tính (Chrome và một trình duyệt khác) và điện thoại.

## A. Thanh điều hướng, chân trang, chế độ sáng / tối

| Mã | Thao tác | Kết quả mong đợi | Máy tính | Điện thoại |
| --- | --- | --- | --- | --- |
| A1 | Mở trang chủ | Thanh điều hướng màu xanh rêu, có logo, Trang chủ, Cách học, Lộ trình, nút mặt trăng, nút Đăng nhập màu xanh chanh | | |
| A2 | Bấm Cách học, Lộ trình trên thanh | Trang cuộn tới đúng mục, mục không bị thanh che mất tiêu đề | | |
| A3 | Bấm nút mặt trăng | Cả trang chuyển sang nền tối, nút đổi thành mặt trời; bấm lần nữa thì về sáng | | |
| A4 | Chọn chế độ tối rồi mở một bài học khác | Bài học vẫn ở chế độ tối (web nhớ lựa chọn) | | |
| A5 | Ở chế độ tối, xem hình mô phỏng | Cần cẩu, ray, băng chuyền vẫn nhìn rõ, không chìm vào nền | | |
| A6 | Bấm Đăng nhập | Hiện thông báo nhỏ ở cuối màn hình, không báo lỗi | | |
| A7 | Kéo xuống cuối trang | Có chân trang: giới thiệu, liên kết, thông tin đề tài | | |
| A8 | Điện thoại: xem thanh điều hướng | Không bị tràn ngang; các mục chữ ẩn bớt nhưng nút sáng/tối và Đăng nhập vẫn còn | — | |

## B. Trang chủ

| Mã | Thao tác | Kết quả mong đợi | Máy tính | Điện thoại |
| --- | --- | --- | --- | --- |
| B1 | Mở trang chủ | Dải đầu trang có hình nền, tiêu đề, 2 nút, ô tiến độ; bên phải robot đang tự sắp xếp dãy 5, 3, 9, 7, 2 | | |
| B2 | Cuộn xuống | Mục Cách học (4 bước) và Lộ trình hiện dần lên | | |
| B3 | Xem lộ trình | 3 bài nhóm Cơ bản, 6 bài nhóm Nâng cao, cạnh tên nhóm có dòng chú thích; mỗi thẻ có hình minh hoạ riêng | | |
| B4 | Bấm thẻ Mảng, Sắp xếp, Tìm kiếm | Mở đúng bài | | |
| B5 | Bấm thẻ bài "Sắp có" | Không mở đi đâu, thẻ nhạt màu | | |
| B6 | Học hết một bài (bấm Tới đến bước cuối) rồi quay lại trang chủ | Ô tiến độ tăng, thẻ bài đó ghi "Đã học ✓", nút Học tiếp dẫn tới bài chưa học | | |

## C. Trang bài học (làm cho cả 3 bài: Mảng, Sắp xếp, Tìm kiếm)

| Mã | Thao tác | Kết quả mong đợi | Mảng | Sắp xếp | Tìm kiếm |
| --- | --- | --- | --- | --- | --- |
| C1 | Mở bài | Có khung Lý thuyết ("… là gì?" và "Cách hoạt động" 4 bước) ở đầu bài | | | |
| C2 | Đổi tab thuật toán | Lý thuyết, mã giả, Python, bài thực hành đổi theo thuật toán | | | |
| C3 | Bấm Tới vài lần | Cần cẩu di chuyển tới đúng ô; ô đang so sánh màu vàng cam, có bảng so sánh (ví dụ 5 > 3) | | | |
| C4 | Sắp xếp nổi bọt / chọn: tới bước đổi chỗ | Hai càng kẹp hai thùng, nhấc lên ở hai độ cao khác nhau, bay chéo rồi đặt xuống | — | | — |
| C5 | Sắp xếp chèn | Càng giữ thùng "value" phía trên; càng kia dịch từng thùng sang phải rồi đặt value vào chỗ trống | — | | — |
| C6 | Tìm kiếm nhị phân | Các ô ngoài đoạn left..right bị mờ; tìm thấy thì ô có màu xanh ngọc | — | — | |
| C7 | Bấm Lùi, Làm lại | Lùi đúng một bước; Làm lại về bước đầu | | | |
| C8 | Kéo thanh tốc độ | Ô số bên cạnh đổi (0,4× … 3,9×), robot chạy nhanh / chậm theo | | | |
| C9 | Đổi tab Mã giả / Python | Tab đang chọn có màu (Mã giả xanh chanh, Python xanh ngọc); dòng đang chạy sáng đúng dòng | | | |
| C10 | Bấm Ví dụ SGK, chạy hết | Đúng số liệu SGK: nổi bọt 10 so sánh / 6 đổi chỗ; chọn 10 / 2; chèn 8 so sánh / 6 lần dịch; tuần tự K = 9 → chỉ số 5 sau 6 so sánh; nhị phân → chỉ số 5 sau 2 so sánh | | | |
| C11 | Nhập dãy sai (chữ, số > 99, 1 số) | Báo lỗi màu đỏ dưới ô nhập, không chạy | | | |
| C12 | Bấm Ngẫu nhiên | Dãy mới, robot vẽ lại đúng số thùng | | | |
| C13 | Chế độ trình chiếu | Ẩn lộ trình, chữ to hơn; bấm lại thì thoát | | | |
| C14 | Điện thoại: khung code nằm dưới | Ngay dưới robot có một dòng hiện câu lệnh đang chạy | | | |

## D. Thực hành viết code (làm cho ít nhất 1 thuật toán mỗi bài)

| Mã | Thao tác | Kết quả mong đợi | Mảng | Sắp xếp | Tìm kiếm |
| --- | --- | --- | --- | --- | --- |
| D1 | Bấm Chạy thử lần đầu | Hiện "Đang tải Python", sau khoảng 5–15 giây in ra kết quả với ví dụ | | | |
| D2 | Viết lời giải đúng, bấm Nộp bài | Tất cả bộ dữ liệu có dấu ✓ xanh, hiện "Đạt …/… bộ dữ liệu" | | | |
| D3 | Viết lời giải sai | Bộ sai có dấu ✗ đỏ, ghi kết quả cần có | | | |
| D4 | Viết sai cú pháp (thiếu dấu :) | Báo "Lỗi: SyntaxError …", không treo trang | | | |
| D5 | Dùng `sorted()` / `max()` (hàm bị cấm) rồi Nộp bài | Báo không được dùng hàm có sẵn | | | |
| D6 | Viết `while True: pass` rồi Nộp bài | Sau khoảng 6 giây báo có thể bị vòng lặp vô hạn; trang vẫn dùng được | | | |
| D7 | Bấm Gợi ý, Khôi phục code mẫu | Hiện gợi ý; code trở về như ban đầu | | | |
| D8 | Viết dở code, tải lại trang | Code vẫn còn (lưu trên máy) | | | |
| D9 | Phím Tab và Enter trong khung code | Tab thụt 4 dấu cách; Enter sau dòng có dấu : thì tự thụt vào | | | |

## Ghi kết quả

Chép bảng vào file `tests/ket-qua-giao-dien-moi.md`, điền Đạt / Lỗi, cuối file ghi danh sách mã Issue đã mở.
