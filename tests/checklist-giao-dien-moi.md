# Checklist kiểm thử giao diện mới

Mở web trên GitHub Pages, bấm **Ctrl + F5** trước khi test. Mỗi dòng ghi **Đạt** hoặc **Lỗi**; lỗi thì mở một Issue trên GitHub (tiêu đề ngắn, kèm ảnh chụp màn hình, ghi rõ trình duyệt và thiết bị).

Thiết bị cần thử: máy tính (Chrome và một trình duyệt khác) và điện thoại.

## A. Thanh điều hướng, chân trang, chế độ sáng / tối

| Mã | Thao tác | Kết quả mong đợi | Máy tính | Điện thoại |
| --- | --- | --- | --- | --- |
| A1 | Mở trang chủ | Thanh điều hướng màu xanh rêu, có logo, Trang chủ, Cách học, Lộ trình, nút mặt trăng, nút Đăng nhập màu xanh chanh |**Đạt** 
(tên logo chỉnh sau khi hoàn chỉnh web)| |
| A2 | Bấm Cách học, Lộ trình trên thanh | Trang cuộn tới đúng mục, mục không bị thanh che mất tiêu đề | | |
| A3 | Bấm nút mặt trăng | Cả trang chuyển sang nền tối, nút đổi thành mặt trời; bấm lần nữa thì về sáng | | |
| A4 | Chọn chế độ tối rồi mở một bài học khác | Bài học vẫn ở chế độ tối (web nhớ lựa chọn) | | |
| A5 | Ở chế độ tối, xem hình mô phỏng của cả 9 bài | Robot, cần cẩu, khay, màn hình và chữ vẫn nhìn rõ, không chìm vào nền | | |
| A6 | Bấm Đăng nhập | Hiện thông báo nhỏ ở cuối màn hình, không báo lỗi | | |
| A7 | Kéo xuống cuối trang | Có chân trang: giới thiệu, liên kết, thông tin đề tài | | |
| A8 | Điện thoại: xem thanh điều hướng | Không bị tràn ngang; các mục chữ ẩn bớt nhưng nút sáng/tối và Đăng nhập vẫn còn | — | |

## B. Trang chủ

| Mã | Thao tác | Kết quả mong đợi | Máy tính | Điện thoại |
| --- | --- | --- | --- | --- |
| B1 | Mở trang chủ | Dải đầu trang có hình nền, tiêu đề, 2 nút, ô tiến độ; bên phải robot đang tự sắp xếp dãy 5, 3, 9, 7, 2 | | |
| B2 | Cuộn xuống | Mục Cách học (4 bước) và Lộ trình hiện dần lên | | |
| B3 | Xem lộ trình | 3 bài nhóm Cơ bản, 6 bài nhóm Nâng cao, cạnh tên nhóm có dòng chú thích; mỗi thẻ có hình minh hoạ riêng | | |
| B4 | Bấm lần lượt 9 thẻ bài | Mở đúng bài | | |
| B5 | Xem trạng thái trên 9 thẻ | Tất cả ghi "Vào học", không còn thẻ "Sắp có" | | |
| B6 | Học hết một bài (bấm Tới đến bước cuối) rồi quay lại trang chủ | Ô tiến độ tăng, thẻ bài đó ghi "Đã học ✓", nút Học tiếp dẫn tới bài chưa học | | |

## C. Trang bài học (làm cho cả 3 bài: Mảng, Sắp xếp, Tìm kiếm)

| Mã | Thao tác | Kết quả mong đợi | Mảng | Sắp xếp | Tìm kiếm |
| --- | --- | --- | --- | --- | --- |
| C1 | Mở bài | Có khung Lý thuyết ("… là gì?" và "Cách hoạt động" 4 bước) ở đầu bài | | | |
| C2 | Đổi tab thuật toán | Lý thuyết, mã giả, Python, bài thực hành đổi theo thuật toán | | | |
| C3 | Bấm Tới vài lần | Ô đang xét màu vàng cam. Mảng: robot bay tới đúng ô, rọi đèn, số bay lên màn hình. Sắp xếp: cần cẩu tới đúng hai ô, có bảng so sánh (ví dụ 5 > 3). Tìm kiếm: hộp đang xét mở nắp, có bảng so sánh với K | | | |
| C4 | Sắp xếp nổi bọt / chọn: tới bước đổi chỗ | Hai càng kẹp hai thùng, nhấc lên ở hai độ cao khác nhau, bay chéo rồi đặt xuống | — | | — |
| C5 | Sắp xếp chèn | Càng giữ thùng "value" phía trên; càng kia dịch từng thùng sang phải rồi đặt value vào chỗ trống | — | | — |
| C6 | Tìm kiếm nhị phân | Mỗi lần chỉ mở hộp ở mid; các hộp ngoài đoạn left..right bị mờ, thanh vàng cam bên dưới ngắn lại theo; tìm thấy thì hộp có màu xanh ngọc | — | — | |
| C7 | Bấm Lùi, Làm lại | Lùi đúng một bước; Làm lại về bước đầu | | | |
| C8 | Kéo thanh tốc độ | Ô số bên cạnh đổi (0,4× … 3,9×), hình chạy nhanh / chậm theo | | | |
| C9 | Đổi tab Mã giả / Python | Tab đang chọn có màu (Mã giả xanh chanh, Python xanh ngọc); dòng đang chạy sáng đúng dòng | | | |
| C10 | Bấm Ví dụ SGK, chạy hết | Đúng số liệu SGK: nổi bọt 10 so sánh / 6 đổi chỗ; chọn 10 / 2; chèn 8 so sánh / 6 lần dịch; tuần tự K = 9 → chỉ số 5 sau 6 so sánh; nhị phân → chỉ số 5 sau 2 so sánh | | | |
| C11 | Nhập dãy sai (chữ, số > 99, 1 số) | Báo lỗi màu đỏ dưới ô nhập, không chạy | | | |
| C12 | Bấm Ngẫu nhiên | Dữ liệu mới, hình vẽ lại đúng số phần tử | | | |
| C13 | Chế độ trình chiếu | Ẩn lộ trình, chữ to hơn; bấm lại thì thoát | | | |
| C14 | Điện thoại: khung code nằm dưới | Ngay dưới hình có một dòng hiện câu lệnh đang chạy | | | |
| C15 | Điện thoại và laptop: bấm Phát, rồi bấm Tới nhiều lần | Hàng nút nằm ngay dưới hình, bấm nút vẫn thấy hình chạy mà không phải cuộn; bấm Tới liên tục thì hàng nút đứng yên | | | |

## C2. Sáu bài nâng cao

C1, C2, C7 đến C9, C12 đến C14 ở trên áp dụng cho cả 6 bài này. Thêm các dòng sau, bấm **Ví dụ mẫu** trước khi chạy:

| Mã | Bài | Thao tác | Kết quả mong đợi | Máy tính | Điện thoại |
| --- | --- | --- | --- | --- | --- |
| N1 | Đệ quy | Giai thừa, chạy hết | 4! = 24 sau 5 lần gọi hàm; các khung mở lồng vào nhau tới GT(0), rồi đóng dần từ trong ra ngoài | | |
| N2 | Đệ quy | Fibonacci, chạy hết | F(4) = 3 sau 9 lần gọi hàm; cây lời gọi mọc dần tới 9 nút, kết quả đi ngược lên nút cha | | |
| N3 | Đệ quy | Tháp Hà Nội, chạy hết | 3 đĩa cần 7 lần chuyển; không lúc nào đĩa lớn nằm trên đĩa nhỏ | | |
| N4 | Đệ quy | Nhập n = 9 | Báo lỗi đỏ, ghi rõ khoảng n được nhập | | |
| N5 | Chia để trị | Chạy hết | Dãy 5, 3, 9, 7, 2 được chia tới từng phần tử rồi trộn thành 2, 3, 5, 7, 9 sau 7 phép so sánh; chia thì số rơi xuống hai khay ở tầng dưới, trộn thì chỉ so hai số đứng đầu của L và R (có dây nối tới bảng so sánh), số nhỏ hơn bay lên chỗ trống kế tiếp của B | | |
| N6 | Cây nhị phân | Dựng cây, chạy hết | Viên bi nhỏ hơn thì rẽ trái, lớn hơn thì rẽ phải; 6 nút, 8 phép so sánh; số trong cây khớp với mảng T bên dưới (con trái 2i + 1, con phải 2i + 2) | | |
| N7 | Cây nhị phân | Tìm trên cây với K = 40, rồi K = 60 | Thấy 40 ở T[4] sau 3 phép so sánh; 60 không có trong cây | | |
| N8 | Cây nhị phân | Ba cách duyệt, chạy hết | Robot đi theo các cành, không nhảy tắt. Trước: 50, 30, 20, 40, 70, 80. Giữa: 20, 30, 40, 50, 70, 80. Sau: 20, 40, 30, 80, 70, 50 | | |
| N9 | Đồ thị & Mê cung | BFS rồi DFS, chạy hết | BFS: nước loang từng vòng, cuối cùng robot đi theo đường 12 bước. DFS: robot kéo dây, gặp ngõ cụt thì quay lại, đường dài 14 bước. Đường đi màu xanh chanh | | |
| N10 | Đồ thị & Mê cung | Bấm vào một ô trên hình | Ô đổi giữa tường và đi được, mô phỏng chạy lại từ đầu; ô X và Đ không đổi được | | |
| N11 | Đồ thị & Mê cung | Bấm chặn hết các ô quanh X | Chạy hết thì báo không có đường đi | | |
| N12 | Ngăn xếp | push, pop, chạy hết | Cần cẩu chỉ lấy thùng trên cùng của ống; lấy ra theo thứ tự 2, 9, 8 | | |
| N13 | Ngăn xếp | Dấu ngoặc: chạy ví dụ mẫu, rồi nhập ([)] | Ví dụ mẫu đúng; ([)] báo sai vì [ không đi với ) | | |
| N14 | Hàng đợi | enqueue, dequeue, chạy hết | Lấy ra theo thứ tự 5, 8, 2; những người đứng sau bước lên một chỗ | | |
| N15 | Hàng đợi | Mảng vòng, chạy hết | enqueue 4 vòng về ô 0; front và rear luôn quay cùng một chiều; enqueue 1 bị báo đầy | | |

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
