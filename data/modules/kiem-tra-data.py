#!/usr/bin/env python3
"""Kiểm tra file dữ liệu trong data/ theo mẫu trong data/schema/.

Chạy ở thư mục gốc của repo:

    python tools/kiem-tra-data.py                          kiểm 3 file bài: mang, sap-xep, tim-kiem
    python tools/kiem-tra-data.py data/modules/mang.json   kiểm đúng file chỉ định (có thể ghi nhiều file)

Script kiểm các việc sau:
  1. Đúng mẫu (schema): data/modules/*.json theo module.schema.json, data/quiz/*.json theo
     quiz.schema.json, data/glossary.json theo glossary.schema.json.
  2. Với file bài: mã Python chạy được (không lỗi cú pháp), mã thuật ngữ trong glossary có trong
     data/glossary.json và gắn với bài đó, dữ liệu mặc định nằm trong inputRule, code Python cho
     kết quả đúng trên dữ liệu mặc định, và các câu quiz cùng bài chỉ dùng thuật toán có trong bài.

Lưu ý: script chạy thử code Python trong file JSON, nên chỉ dùng với file của nhóm mình.

Nên cài thêm thư viện cho bước 1 đầy đủ nhất:  pip install jsonschema
Nếu chưa cài, script dùng bộ kiểm tra rút gọn có sẵn, đủ cho các mẫu hiện tại.
"""
import ast
import contextlib
import io
import json
import os
import re
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8")      # để in tiếng Việt trên terminal Windows
except Exception:
    pass

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BAI_MAC_DINH = ["mang", "sap-xep", "tim-kiem"]


def doc_json(duong_dan):
    with open(duong_dan, encoding="utf-8") as f:
        return json.load(f)


# ---------- 1. Kiểm theo schema ----------

def _dung_kieu(t, v):
    return {
        "object": isinstance(v, dict),
        "array": isinstance(v, list),
        "string": isinstance(v, str),
        "integer": isinstance(v, int) and not isinstance(v, bool),
        "number": isinstance(v, (int, float)) and not isinstance(v, bool),
        "boolean": isinstance(v, bool),
        "null": v is None,
    }[t]


def kiem_rut_gon(sch, v, p="$"):
    """Bộ kiểm tra rút gọn: chỉ hỗ trợ các từ khoá có trong data/schema/."""
    loi = []
    t = sch.get("type")
    if t is not None:
        cac_kieu = t if isinstance(t, list) else [t]
        if not any(_dung_kieu(x, v) for x in cac_kieu):
            return ["%s: sai kiểu dữ liệu, cần %s" % (p, " hoặc ".join(cac_kieu))]
    if "enum" in sch and v not in sch["enum"]:
        loi.append("%s: giá trị %r không nằm trong %s" % (p, v, sch["enum"]))
    if isinstance(v, str):
        if "pattern" in sch and not re.search(sch["pattern"], v):
            loi.append("%s: %r không đúng dạng %s" % (p, v, sch["pattern"]))
        if "minLength" in sch and len(v) < sch["minLength"]:
            loi.append("%s: chuỗi quá ngắn" % p)
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        if "minimum" in sch and v < sch["minimum"]:
            loi.append("%s: %r nhỏ hơn %r" % (p, v, sch["minimum"]))
        if "maximum" in sch and v > sch["maximum"]:
            loi.append("%s: %r lớn hơn %r" % (p, v, sch["maximum"]))
    if isinstance(v, list):
        if "minItems" in sch and len(v) < sch["minItems"]:
            loi.append("%s: cần ít nhất %d phần tử, đang có %d" % (p, sch["minItems"], len(v)))
        if "maxItems" in sch and len(v) > sch["maxItems"]:
            loi.append("%s: chỉ được tối đa %d phần tử, đang có %d" % (p, sch["maxItems"], len(v)))
        if "items" in sch:
            for i, x in enumerate(v):
                loi += kiem_rut_gon(sch["items"], x, "%s[%d]" % (p, i))
    if isinstance(v, dict):
        for r in sch.get("required", []):
            if r not in v:
                loi.append("%s: thiếu trường %s" % (p, r))
        thuoc_tinh = sch.get("properties", {})
        for k, sub in thuoc_tinh.items():
            if k in v:
                loi += kiem_rut_gon(sub, v[k], "%s.%s" % (p, k))
        ap = sch.get("additionalProperties")
        for k in v:
            if k in thuoc_tinh:
                continue
            if ap is False:
                loi.append("%s: trường %s không có trong mẫu" % (p, k))
            elif isinstance(ap, dict):
                loi += kiem_rut_gon(ap, v[k], "%s.%s" % (p, k))
    if "anyOf" in sch and not any(not kiem_rut_gon(s, v, p) for s in sch["anyOf"]):
        loi.append("%s: không khớp dạng nào được phép" % p)
    if "oneOf" in sch and sum(1 for s in sch["oneOf"] if not kiem_rut_gon(s, v, p)) != 1:
        loi.append("%s: phải khớp đúng một dạng được phép" % p)
    return loi


def kiem_schema(schema, du_lieu):
    try:
        import jsonschema
    except ImportError:
        return kiem_rut_gon(schema, du_lieu), "bộ kiểm tra rút gọn"
    kiem = jsonschema.Draft7Validator(schema)
    loi = []
    for e in sorted(kiem.iter_errors(du_lieu), key=lambda x: [str(i) for i in x.absolute_path]):
        vi_tri = "$" + "".join("[%d]" % i if isinstance(i, int) else ".%s" % i for i in e.absolute_path)
        loi.append("%s: %s" % (vi_tri, e.message))
    return loi, "jsonschema"


def chon_schema(duong_dan):
    ten = os.path.basename(duong_dan)
    thu_muc = os.path.basename(os.path.dirname(os.path.abspath(duong_dan)))
    if ten == "glossary.json":
        return "glossary.schema.json", "glossary"
    if thu_muc == "modules" and ten == "index.json":
        return None, "index"
    if thu_muc == "modules":
        return "module.schema.json", "module"
    if thu_muc == "quiz":
        return "quiz.schema.json", "quiz"
    return None, None


# ---------- 2. Kiểm nội dung bài ----------

BAI_TAP = "bai-tap-tu-thuc-hien"       # trạng thái của thuật toán chỉ là bài tập, chưa có lời giải
HAM_SAP_XEP = ("bubble", "selection", "insertion")
HAM_TIM_KIEM = ("tuan-tu", "nhi-phan")


def tach_input(inp):
    """Trả về (mảng, key) từ defaultInput: dãy số, mảng 2 chiều hoặc {array, key}."""
    if isinstance(inp, dict):
        return inp.get("array"), inp.get("key")
    return inp, None


def kiem_trong_quy_tac(inp, rule, p):
    loi = []
    arr, key = tach_input(inp)
    if not isinstance(arr, list):
        return ["%s: defaultInput phải là dãy số hoặc {array, key}" % p]
    hai_chieu = bool(arr) and isinstance(arr[0], list)
    gia_tri = [x for h in arr for x in h] if hai_chieu else list(arr)
    if not hai_chieu:
        if "minLength" in rule and len(arr) < rule["minLength"]:
            loi.append("%s: dãy có %d số, ít hơn minLength %d" % (p, len(arr), rule["minLength"]))
        if "maxLength" in rule and len(arr) > rule["maxLength"]:
            loi.append("%s: dãy có %d số, nhiều hơn maxLength %d" % (p, len(arr), rule["maxLength"]))
    if key is not None:
        gia_tri.append(key)
    for x in gia_tri:
        if "minValue" in rule and x < rule["minValue"]:
            loi.append("%s: giá trị %s nhỏ hơn minValue %s" % (p, x, rule["minValue"]))
        if "maxValue" in rule and x > rule["maxValue"]:
            loi.append("%s: giá trị %s lớn hơn maxValue %s" % (p, x, rule["maxValue"]))
    return loi


def chay_code(ma_nguon, moi_truong):
    """Chạy đoạn code trong moi_truong và trả về chữ mà code in ra màn hình."""
    ra = io.StringIO()
    with contextlib.redirect_stdout(ra):
        exec(compile(ma_nguon, "<python>", "exec"), moi_truong)
    return ra.getvalue()


def ten_ham(ma_nguon):
    return [n.name for n in ast.parse(ma_nguon).body if isinstance(n, ast.FunctionDef)]


def chay_thu(aid, ma_nguon, inp):
    """Chạy code Python trên dữ liệu mặc định. Trả về None nếu đúng, hoặc câu mô tả lỗi."""
    arr, key = tach_input(inp)
    if aid in HAM_SAP_XEP or aid in HAM_TIM_KIEM:
        ham = ten_ham(ma_nguon)
        if len(ham) != 1:
            return "cần đúng 1 hàm def, đang có %d" % len(ham)
        env = {}
        chay_code(ma_nguon, env)
        f = env[ham[0]]
        if aid in HAM_SAP_XEP:
            a = list(arr)
            f(a)
            return None if a == sorted(arr) else "sắp xếp ra %s, cần %s" % (a, sorted(arr))
        if aid == "nhi-phan" and list(arr) != sorted(arr):
            return "dãy mặc định của tìm nhị phân phải đã sắp xếp tăng dần (code này chỉ đúng cho dãy tăng dần)"
        r = f(list(arr), key)
        if key in arr:
            dung = r == arr.index(key) if aid == "tuan-tu" else (isinstance(r, int) and 0 <= r < len(arr) and arr[r] == key)
        else:
            dung = r == -1
        return None if dung else "trả về %r với K = %r trên %s" % (r, key, arr)
    if aid == "tong":
        env = {"marks": list(arr)}
        ra = chay_code(ma_nguon, env)
        ok = env.get("total") == sum(arr) and abs(float(ra.strip() or "nan") - sum(arr) / len(arr)) < 1e-9
        return None if ok else "total = %r, in ra %r; cần tổng %s và in trung bình" % (env.get("total"), ra.strip(), sum(arr))
    if aid == "lon-nhat":
        env = {"marks": list(arr)}
        chay_code(ma_nguon, env)
        return None if env.get("Max") == max(arr) else "Max = %r, cần %s" % (env.get("Max"), max(arr))
    if aid == "nho-nhat":
        env = {"marks": list(arr)}
        chay_code(ma_nguon, env)
        return None if env.get("Min") == min(arr) else "Min = %r, cần %s" % (env.get("Min"), min(arr))
    if aid == "tong-hai-chieu":
        env = {"marks_all": [list(h) for h in arr], "n": len(arr)}
        chay_code(ma_nguon, env)
        return None if env.get("total") == sum(arr[-1]) else "total cuối = %r, cần tổng hàng cuối %s" % (env.get("total"), sum(arr[-1]))
    if aid == "duyet-ma-tran":
        if len(arr) != 3 or any(len(h) != 3 for h in arr):
            return "code dùng range(3) nên dữ liệu mặc định phải là ma trận 3 x 3"
        ra = chay_code(ma_nguon, {"A": [list(h) for h in arr]})
        can = "".join("".join("%s " % x for x in h) + "\n" for h in arr)
        return None if ra == can else "in ra %r, cần %r" % (ra, can)
    if aid == "trung-binh-hang":
        khung = "max_avg = 0\nindex_max_avg = -1\nfor i in range(len(marks_all)):\n    total = sum(marks_all[i])\n"
        khung += "\n".join("    " + d for d in ma_nguon.split("\n"))
        env = {"marks_all": [list(h) for h in arr]}
        chay_code(khung, env)
        tb = [sum(h) / len(h) for h in arr]
        can = tb.index(max(tb))
        return None if env.get("index_max_avg") == can else "index_max_avg = %r, cần %d" % (env.get("index_max_avg"), can)
    return None     # thuật toán chưa có phép thử riêng: bỏ qua


def kiem_noi_dung(du_lieu, thuat_ngu, quiz):
    loi = []
    rule = du_lieu.get("inputRule", {})
    if "defaultInput" in du_lieu:
        loi += kiem_trong_quy_tac(du_lieu["defaultInput"], rule, "$.defaultInput")
    for ma in du_lieu.get("glossary", []):
        if ma not in thuat_ngu:
            loi.append("$.glossary: mã thuật ngữ %r chưa có trong data/glossary.json" % ma)
        elif du_lieu["id"] not in thuat_ngu[ma]:
            loi.append("$.glossary: thuật ngữ %r không gắn với bài %r trong data/glossary.json (đang gắn với %s)"
                       % (ma, du_lieu["id"], thuat_ngu[ma]))
    ma_cac_tt = [tt.get("id") for tt in du_lieu.get("algorithms", [])]
    for ma in {x for x in ma_cac_tt if ma_cac_tt.count(x) > 1}:
        loi.append("$.algorithms: mã thuật toán %r bị trùng" % ma)
    for idx, tt in enumerate(du_lieu.get("algorithms", [])):
        aid = tt.get("id", "?")
        p = "$.algorithms[%d] (%s)" % (idx, aid)
        inp = tt.get("defaultInput", du_lieu.get("defaultInput"))
        if "defaultInput" in tt:
            loi += kiem_trong_quy_tac(tt["defaultInput"], rule, p + ".defaultInput")
        if "python" not in tt:
            if tt.get("status") != BAI_TAP:
                loi.append("%s: chưa có trường python" % p)
            continue
        dong = tt["python"]
        if not (isinstance(dong, list) and dong and all(isinstance(x, str) for x in dong)):
            loi.append("%s.python: phải là danh sách các dòng chữ" % p)
            continue
        ma_nguon = "\n".join(dong)
        try:
            ast.parse(ma_nguon)
        except SyntaxError as e:
            loi.append("%s.python: lỗi cú pháp ở dòng %s của đoạn code: %s" % (p, e.lineno, e.msg))
            continue
        if inp is None:
            continue
        try:
            mo_ta = chay_thu(aid, ma_nguon, inp)
        except Exception as e:       # lỗi khi chạy thử, ví dụ chỉ số ngoài mảng
            mo_ta = "lỗi khi chạy thử: %s: %s" % (type(e).__name__, e)
        if mo_ta:
            loi.append("%s.python: %s" % (p, mo_ta))
    if quiz:
        for q in quiz.get("questions", []):
            tt = q.get("algorithm")
            if tt is not None and tt not in ma_cac_tt:
                loi.append("data/quiz/%s.json: câu %s dùng thuật toán %r, bài này không có thuật toán đó"
                           % (du_lieu["id"], q.get("id", "?"), tt))
    return loi


# ---------- Chạy ----------

def main(argv):
    if argv:
        cac_file = argv
    else:
        cac_file = [os.path.join(GOC, "data", "modules", b + ".json") for b in BAI_MAC_DINH]
    glossary_path = os.path.join(GOC, "data", "glossary.json")
    thuat_ngu = {}
    if os.path.exists(glossary_path):
        thuat_ngu = {t["id"]: t.get("modules", []) for t in doc_json(glossary_path).get("terms", []) if "id" in t}

    co_loi = False
    ten_bo_kiem = ""
    for duong_dan in cac_file:
        ten_hien = os.path.relpath(duong_dan, GOC) if os.path.abspath(duong_dan).startswith(GOC) else duong_dan
        if not os.path.exists(duong_dan):
            print("LỖI  %s: không tìm thấy file" % ten_hien)
            co_loi = True
            continue
        ten_schema, loai = chon_schema(duong_dan)
        if loai == "index":
            print("BỎ QUA  %s: chưa có mẫu cho file danh sách bài" % ten_hien)
            continue
        if ten_schema is None:
            print("BỎ QUA  %s: không biết dùng mẫu nào" % ten_hien)
            continue
        try:
            du_lieu = doc_json(duong_dan)
        except ValueError as e:
            print("LỖI  %s: không đọc được JSON (%s)" % (ten_hien, e))
            co_loi = True
            continue
        schema = doc_json(os.path.join(GOC, "data", "schema", ten_schema))
        loi, ten_bo_kiem = kiem_schema(schema, du_lieu)
        if loai == "module" and not loi:
            quiz_path = os.path.join(GOC, "data", "quiz", str(du_lieu.get("id")) + ".json")
            quiz = doc_json(quiz_path) if os.path.exists(quiz_path) else None
            loi += kiem_noi_dung(du_lieu, thuat_ngu, quiz)
        if loi:
            co_loi = True
            print("LỖI  %s (%d chỗ)" % (ten_hien, len(loi)))
            for x in loi:
                print("   - " + x)
        else:
            print("OK   %s" % ten_hien)

    if ten_bo_kiem == "bộ kiểm tra rút gọn":
        print("\n(Đang dùng bộ kiểm tra rút gọn. Cài thêm bằng: pip install jsonschema)")
    return 1 if co_loi else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
