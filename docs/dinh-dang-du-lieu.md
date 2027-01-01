# Định dạng dữ liệu

Tài liệu này quy định cách viết dữ liệu dùng chung trong web. Các bạn lập trình dựa vào đây để viết code đọc dữ liệu, các bạn nội dung dựa vào đây để soạn câu hỏi, thuật ngữ và mã giả.

## 1. Quy ước chung

Các bước mô phỏng được code tạo ra khi chạy, không soạn tay. Mỗi thuật toán có một hàm gen(input), hàm này chạy thuật toán trên dữ liệu đầu vào và lưu lại từng bước, giống cách demo Sắp xếp đang làm. Làm như vậy vì học sinh có thể tự nhập dãy số khác (FR-SORT-05, FR-SEARCH-04), nên không thể soạn trước các bước cho mọi dãy.

Phần chữ được để trong thư mục data/, không viết trong code. Mã giả, lời giới thiệu, độ phức tạp, câu hỏi và thuật ngữ đều là file JSON. Khi cần sửa chữ thì chỉ sửa file JSON.

Mỗi bài gồm ba phần:

| Phần | Vị trí | Người phụ trách |
| --- | --- | --- |
| Code tạo các bước | modules/<mã-bài>/ | Nhóm của Hạnh và Dương |
| Nội dung bài | data/modules/<mã-bài>.json | Nhóm còn lại soạn, nhóm Hạnh và Dương kiểm tra định dạng |
| Câu hỏi củng cố | data/quiz/<mã-bài>.json | Nhóm còn lại |

Thuật ngữ của tất cả các bài để chung trong file data/glossary.json.

Mã bài viết thường, không dấu, các chữ nối bằng dấu gạch ngang: mang, sap-xep, tim-kiem, de-quy, chia-de-tri, cay-nhi-phan, do-thi, ngan-xep, hang-doi.

## 2. Một bước mô phỏng

Tên các trường giữ giống demo Sắp xếp để không phải sửa lại code đã viết.

| Trường | Kiểu | Bắt buộc | Ý nghĩa |
| --- | --- | --- | --- |
| array | mảng số | có | Giá trị của mảng ở bước này |
| compare | mảng chỉ số | có | Các ô đang được so sánh (màu vàng, viền đậm) |
| swap | mảng chỉ số | có | Các ô đang đổi chỗ hoặc được ghi giá trị (màu đỏ, viền nét đứt) |
| done | mảng chỉ số | có | Các ô đã đúng vị trí (màu xanh lá, có dấu ✓) |
| ptr | đối tượng tên - chỉ số | không | Con trỏ vẽ dưới ô, ví dụ {"left": 0, "mid": 3, "right": 6}. Hai con trỏ trùng ô thì gộp tên; chỉ số ngoài 0..n−1 (ví dụ j = −1) thì không vẽ |
| vars | đối tượng tên - giá trị | có | Giá trị các biến hiện ở bảng biến, ví dụ {"i": 0, "j": 2}. Bước chưa có biến nào thì ghi {} |
| line | số nguyên | có | Dòng mã giả đang chạy, đếm từ 0 và phải nhỏ hơn số dòng mã giả của thuật toán; ghi -1 nếu không tô dòng nào (bước mở đầu) |
| linePy | số nguyên | không | Dòng Python đang chạy, đếm từ 0 theo mảng `python` của thuật toán; ghi -1 hoặc bỏ trống nếu không tô dòng nào. Khung trang học tô dòng theo `line` khi xem tab Mã giả, theo `linePy` khi xem tab Python |
| explain | chuỗi | có | Câu giải thích của bước |
| cmp, sw | số nguyên | không | Số phép so sánh và số lần đổi chỗ (hoặc dịch) tính đến bước này |
| anim | "swap" hoặc null | không | Có chạy hiệu ứng trượt khi chuyển sang bước này hay không. Bước ghi giá trị (như dịch phần tử của sắp xếp chèn) để null |
| ids | mảng số | không | Mã của từng ô, chỉ dùng trong code để làm hiệu ứng trượt. Khi đổi chỗ thì mã đi theo giá trị; khi ghi giá trị mới vào ô thì cấp mã mới |
| open | mảng chỉ số | không | Bài Tìm kiếm: các ô đã so sánh với K, tức là các hộp đã mở nắp |
| ms | số nguyên | không | Thời gian tối thiểu của hiệu ứng (mili giây), cho bước cần chạy lâu hơn tốc độ đang chọn |

Ô không có trong compare, swap và done là ô chưa xét (màu xám). Nếu một ô có trong nhiều trường thì ưu tiên swap trước, rồi đến compare, cuối cùng là done.

Ví dụ một bước của sắp xếp nổi bọt:

```json
{
  "array": [3, 5, 8, 1],
  "compare": [1, 2], "swap": [], "done": [],
  "ptr": { "j": 1, "j+1": 2 },
  "vars": { "i": 0, "j": 1 },
  "line": 2,
  "explain": "So sánh A[1]=5 và A[2]=8: 5 ≤ 8 nên giữ nguyên.",
  "cmp": 2, "sw": 1
}
```

### Cách viết câu giải thích (explain)

1. Mỗi bước viết một câu, khoảng 25 chữ trở xuống. Riêng bước mở đầu, bước kết thúc và bước đặt x vào chỗ trống (sắp xếp chèn) được viết hai câu ngắn, tổng vẫn không quá 25 chữ.
2. Ghi giá trị cụ thể đang xét, ví dụ A[1]=5.
3. Nói luôn kết quả và lý do trong câu, ví dụ "5 > 3 nên đổi chỗ".
4. Chỉ dùng tên biến có trong mã giả của bài và dùng thuật ngữ giống SGK.

### Mảng hai chiều và mê cung

Với các bài vẽ dạng lưới, bước mô phỏng dùng trường grid (mảng gồm các hàng) thay cho array. Các trường compare, swap, done khi đó ghi theo cặp [hàng, cột].

```json
{ "grid": [[1, 2, 3], [4, 5, 6]], "compare": [[1, 2]], "swap": [], "done": [[0, 0], [0, 1]],
  "vars": { "i": 1, "j": 2, "s": 15 }, "line": 3, "explain": "Cộng B[1][2]=6 vào s, được s = 21." }
```

### Bài 4 đến 9: bước có trường kind

Sáu bài nâng cao không vẽ mảng một chiều nên bước không có array hay grid. Thay vào đó có trường kind cho biết cách vẽ, và phần hình nằm ở `modules/<mã-bài>/ve.js`. Các trường vars, line, linePy, explain, cmp, sw dùng như trên; compare, swap, done để mảng rỗng (riêng "tron" ghi compare là mã hai phần tử đang so sánh).

| kind | Dùng cho | Trường của hình |
| --- | --- | --- |
| khung | Giai thừa | n, frames (các lời gọi chưa xong, khung ngoài cùng đứng đầu), up (giá trị khung con vừa trả về), result (dòng chữ lớn ở bước đầu và bước cuối) |
| cay-goi | Fibonacci | nodes (cây lời gọi: p là nút cha, d là tầng, x từ 0 đến 1), depth, leaves (số lá), up ({from, to, v}: kết quả đi từ nút con lên nút cha), result |
| ha-noi | Tháp Hà Nội | rods (3 cọc, mỗi cọc ghi cỡ đĩa từ đáy lên), at (cọc cần cẩu đang đứng), carry (đĩa vừa chuyển), stack (ngăn xếp lời gọi), cap (số tầng nhiều nhất của stack) |
| tron | Sắp xếp trộn | n, depth, segs (các đoạn), cells (các phần tử), at ({l, r}: đoạn đang làm), phase ("chia", "tron", "xong", để trống ở bước đầu), head ({i, j}: mã hai số đứng đầu L và R, chỉ có khi đang trộn), badge (chữ trong bảng so sánh) |
| cay | Cây nhị phân | mode ("dung", "tim", "duyet"), size (số ô của T), nodes, cur (ô đang xét), next (ô sẽ sang), key (số K đang lăn), wait (các số đang chờ), placed (nút vừa đặt), bot (nút robot đang đứng), out (các nút đã in), badge |
| me-cung | BFS, DFS | mode ("bfs", "dfs"), maze (0 đi được, 1 tường), st (trạng thái từng ô), txt (chữ trong ô), from, to, bot (ô đang xét), wait (các ô đang chờ trong Q hoặc S), waitName, way (đường tìm được, từ X tới Đ), back (true khi đang quay lui) |
| ngan-xep | Ngăn xếp | stack, out (đã lấy ra), chips (các lệnh), perRow, badge, carry (vừa lấy ra) |
| hang-doi | Hàng đợi | queue, out, chips, carry |
| vong | Hàng đợi trong mảng vòng | size, slots (ô trống ghi null), front, count, out, chips, carry |

Mỗi vật trong hình có trường st là màu trạng thái: idle, cmp, swap, done, way (xem `docs/giao-dien-chung.md`). Vật giữ nguyên id giữa hai bước thì di chuyển từ chỗ cũ sang chỗ mới, nên không đổi id của một phần tử đang được di chuyển.

Dữ liệu vào (defaultInput) của từng bài:

| Bài | Dạng dữ liệu |
| --- | --- |
| de-quy | một số n |
| chia-de-tri | dãy số |
| cay-nhi-phan | {"array": [50, 30, 70], "key": 40}, key chỉ dùng khi tìm |
| do-thi | mảng hai chiều 6 hàng, 8 cột, gồm 0 và 1; xuất phát ở góc trên trái, đích ở góc dưới phải |
| ngan-xep | [["push", 5], ["pop"]], hoặc {"text": "([])"} với bài kiểm tra dấu ngoặc |
| hang-doi | [["enqueue", 5], ["dequeue"]] |

## 3. Nội dung bài: data/modules/<mã-bài>.json

```json
{
  "id": "sap-xep",
  "title": "Sắp xếp",
  "order": 2,
  "level": "bat-buoc",
  "sgk": "Tin học 11, Bài 21–22",
  "intro": "Câu giới thiệu ngắn hiện ở đầu bài.",
  "defaultInput": [5, 3, 8, 1, 9, 2],
  "inputRule": { "minLength": 2, "maxLength": 10, "minValue": 0, "maxValue": 99 },
  "algorithms": [
    {
      "id": "bubble",
      "name": "Sắp xếp nổi bọt",
      "pseudocode": ["for i ← 0 đến n−2:", "  for j ← 0 đến n−2−i:", "    nếu A[j] > A[j+1]:", "      đổi chỗ A[j] và A[j+1]", "kết thúc"],
      "complexity": "Cần khoảng n(n−1)/2 phép so sánh, độ phức tạp O(n²).",
      "counterLabels": { "cmp": "Số phép so sánh", "sw": "Số lần đổi chỗ" }
    }
  ],
  "glossary": ["mang", "chi-so", "phep-so-sanh", "doi-cho"]
}
```

Giải thích một số trường:

- level ghi bat-buoc hoặc nen-co.
- Mỗi thuật toán có pseudocode (mã giả); thuật toán có code Python theo SGK thì thêm python.
- python là danh sách các dòng code, mỗi dòng một chuỗi, thụt dòng bằng 4 dấu cách; tên hàm và tên biến theo SGK.
- note là ghi chú ngắn của một thuật toán (nguồn SGK, điều kiện áp dụng). status ghi bai-tap-tu-thuc-hien cho thuật toán chỉ là bài tập, SGK chưa có lời giải.
- defaultInput có thể đặt riêng cho từng thuật toán (thay cho defaultInput của bài). Với tìm kiếm ghi dạng {"array": [...], "key": số}.
- line trong mỗi bước chỉ vào dòng của pseudocode thuộc cùng thuật toán. Vì vậy khi thêm hoặc bớt dòng mã giả cần báo nhóm lập trình để chỉnh lại số dòng.
- complexity hiện trong mục "Xem thêm".
- glossary là danh sách mã thuật ngữ dùng trong bài, để trang bài học tô màu và cho học sinh bấm xem nghĩa.

### Lý thuyết và bài thực hành của từng thuật toán

Mỗi thuật toán có thể có thêm hai phần. Trang học tự hiện khung **Lý thuyết** ở đầu bài và khung **Thực hành viết code** ở cuối bài khi có các phần này; thiếu phần nào thì khung đó tự ẩn.

```json
"theory": {
  "what": "Định nghĩa 2–3 câu.",
  "idea": "Một câu ví dụ đời thường.",
  "tags": ["So sánh hai phần tử kề nhau", "O(n²)"],
  "steps": ["Bước 1 ...", "Bước 2 ...", "Bước 3 ...", "Bước 4 ..."]
},
"practice": {
  "fn": "bubble_sort",
  "task": "Viết hàm `bubble_sort(A)` sắp xếp danh sách `A` tăng dần ...",
  "example": "bubble_sort([5, 3, 9, 7, 2]) → [2, 3, 5, 7, 9]",
  "starter": ["def bubble_sort(A):", "    n = len(A)", "    # Viết code ở đây", "", "    return A"],
  "hint": "Gợi ý hiện khi học sinh bấm nút Gợi ý.",
  "forbid": ["sorted(", ".sort("],
  "inPlace": 0,
  "tests": [
    { "args": [[5, 3, 9, 7, 2]], "expect": [2, 3, 5, 7, 9] },
    { "args": [[]], "expect": [] }
  ]
}
```

- Trong what, steps, task, hint: chữ đặt giữa hai dấu \` (ví dụ \`A[j]\`) hiện thành chữ code.
- steps nên có đúng 4 bước, mỗi bước một câu ngắn, dùng tên biến giống mã giả.
- fn là tên hàm học sinh phải viết, chỉ gồm chữ thường, số và dấu gạch dưới.
- starter là code mẫu ban đầu, mỗi dòng một chuỗi, thụt dòng 4 dấu cách.
- forbid là các đoạn code không được dùng (ví dụ hàm có sẵn làm thay thuật toán). Code có chứa một đoạn trong đây thì không được nộp.
- tests: mỗi bộ gồm args (danh sách tham số truyền vào hàm, theo đúng thứ tự) và expect (kết quả đúng). Nên có khoảng 8 bộ, gồm cả trường hợp đặc biệt như dãy rỗng, dãy 1 phần tử, có số trùng.
- inPlace: hàm sửa trực tiếp tham số thứ mấy (đếm từ 0) mà không return thì ghi số đó, để vẫn chấm được. Ví dụ hàm sắp xếp sửa thẳng A thì ghi 0.
- Nút **Chạy thử** chạy hàm với bộ tests đầu tiên; nút **Nộp bài** chạy tất cả. Python chạy ngay trên trình duyệt (Pyodide), lần bấm đầu tiên cần tải khoảng 5–15 giây; code chạy quá 6 giây thì tự dừng.

Danh sách các bài cho trang chủ nằm trong file data/modules/index.json.

## 4. Câu hỏi củng cố: data/quiz/<mã-bài>.json

```json
{
  "module": "sap-xep",
  "questions": [
    {
      "id": "sap-xep-01",
      "algorithm": "bubble",
      "level": "nhan-biet",
      "question": "Sắp xếp nổi bọt so sánh những cặp phần tử nào?",
      "options": ["Hai phần tử bất kỳ", "Hai phần tử kề nhau A[j] và A[j+1]", "Phần tử đầu và phần tử cuối"],
      "answer": 1,
      "explain": "Thuật toán chỉ so sánh và đổi chỗ các cặp kề nhau."
    }
  ]
}
```

- answer là vị trí của đáp án đúng trong options, đếm từ 0.
- algorithm là mã thuật toán mà câu hỏi thuộc về, hoặc null nếu câu hỏi chung cho cả bài.
- level ghi một trong ba mức: nhan-biet, thong-hieu, van-dung.
- Mỗi câu có 3 hoặc 4 phương án. Các phương án sai nên là những lỗi học sinh hay nhầm.
- explain giải thích vì sao đáp án đúng, hiện ra sau khi học sinh chọn.

Do đáp án nằm trong file công khai nên học sinh xem mã nguồn vẫn thấy được. Với câu hỏi tự ôn tập thì điều này chấp nhận được. Nếu sau này cần chấm điểm thì sẽ chuyển đáp án lên máy chủ.

## 5. Thuật ngữ: data/glossary.json

```json
{
  "terms": [
    { "id": "chi-so", "vi": "Chỉ số", "en": "Index", "definition": "Số thứ tự xác định vị trí phần tử trong mảng, bắt đầu từ 0.", "modules": ["mang", "sap-xep", "tim-kiem"] }
  ]
}
```

- id viết thường, không dấu, nối bằng gạch ngang. Khi đã dùng rồi thì không đổi id.
- definition viết một câu, khoảng 25 chữ trở xuống, dùng từ ngữ giống SGK.

## 6. Kiểm tra file trước khi mở PR

Các mẫu kiểm tra (JSON Schema) nằm trong thư mục data/schema/:

| File dữ liệu | Mẫu kiểm tra |
| --- | --- |
| Bước mô phỏng (khi xuất JSON) | step.schema.json |
| data/modules/<mã-bài>.json | module.schema.json |
| data/quiz/<mã-bài>.json | quiz.schema.json |
| data/glossary.json | glossary.schema.json |

### Tệp JSON xuất từ demo

Nút xuất của demo Sắp xếp tạo file có dạng:

```json
{ "module": "sort", "algo": "bubble", "input": [5, 3, 8, 1, 9, 2], "steps": [ ... ] }
```

Mỗi phần tử của steps chỉ giữ 7 trường array, compare, swap, done, vars, line, explain (bỏ ptr, cmp, sw, anim, ids) nên vẫn đúng step.schema.json. Mẫu này chỉ kiểm tra từng bước, không kiểm tra phần bao ngoài (module, algo, input). Giá trị module của demo hiện là "sort", chưa trùng mã bài "sap-xep" ở mục 1; sẽ đổi khi tách code ở các nhiệm vụ sau.

Trước khi mở PR có file JSON, vào trang https://www.jsonschemavalidator.net, dán mẫu kiểm tra vào khung bên trái và file của mình vào khung bên phải. Nếu trang báo "No errors found" thì file đúng định dạng.
