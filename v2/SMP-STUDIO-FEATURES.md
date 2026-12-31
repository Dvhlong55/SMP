# SMP Studio — Bản Kiểm Kê Tính Năng Đầy Đủ (A → Z)

> **Mục đích:** Danh sách chuẩn hóa toàn bộ tính năng đang có và quy ước UX của **SMP Studio** (`/tools/extra-latex`), dùng làm tài liệu gốc để **không bao giờ làm mất tính năng cũ** khi nâng cấp.

---

## 1. Thanh điều hướng trên cùng (Top Bar)
- **Nút Quay lại (`←`):** trở về Studio Dashboard (quản lý sổ tay, thư mục, thùng rác).
- **Tab tài liệu (Multi-tab):** mở song song nhiều sổ tay, kéo thả tab sang nửa trái màn hình để bật **Xem song song (Split View)**.
- **Nút `+`:** thêm trang mới.
- **Nút Lưới trang:** xem toàn bộ trang dạng thumbnail.
- **Nút Trình chiếu (`▶`):** chế độ trình chiếu / Zen fullscreen.
- **Nút Đồng hồ (`Timer`):** đếm ngược / bấm giờ làm bài (hỗ trợ Light & Dark Mode).
- **Undo / Redo:** hoàn tác / làm lại (hỗ trợ `Ctrl+Z` / `Ctrl+Y`, chuột phải trên canvas = Undo, chạm 2/3 ngón trên iPad).
- **Cài đặt (`⚙`):**
  - Chế độ giấy (`A4`, `Beamer`, `Vô hạn`), nền giấy (`Trắng`, `Kẻ ngang`, `Ô ly`, `Chấm bi`, `Parchment`).
  - **Khóa Zoom (`zoomLocked`)**.
  - **Độ trong suốt kính (`glassOpacity`):** thanh trượt chỉnh độ trong suốt Liquid Glass (`--studio-surface`).
  - **Xem song song (`Split View`):** mở **Web SMP** (đọc bài viết `smp-math.com` ngay cạnh vở nháp) hoặc mở sổ tay thứ 2.
  - **Chỉ dùng Apple Pencil (`applePencilOnly`)** & **Smart Ink Auto-Label**.
  - **Phiên bản & Kiểm tra cập nhật** (đối chiếu `CACHE_NAME` từ `/service-worker.js`).
- **Chia sẻ / Xuất (`↗`):**
  - Copy link chia sẻ tương tác (`#smp=`, giới hạn 2MB).
  - Lưu / Nhập file `.smpnote` (giới hạn 25MB).
  - Xuất **PDF**, **Copy TikZ**, **Copy LaTeX / MathType**, **Tải `.tex`**.

---

## 2. Nút nổi góc trên bên trái (Left-hand Quick Tool)
- **Nút Bàn tay (`select`):**
  - Bấm 1 lần: chuyển sang chế độ **Bàn tay (`select`)** — kéo điểm hình học tự do, chọn đối tượng, hoặc kéo nền bảng; đồng thời dọn sạch `geoPendingIds`, đóng flyout mở sẵn.
  - Bấm lần 2: quay lại đúng cây bút vừa dùng.

---

## 3. Thanh công cụ nổi bên phải (Floating Liquid Glass Rail)
Nút chuyển 4 trụ cột ở đầu thanh (tự đóng khi bấm ra ngoài bảng vẽ):

### 3.1. Trụ cột Viết tay (`ink`)
- **Hộp bút cá nhân (tối đa 6 bút):** Bút máy (`fountain`), Bút bi (`ballpoint`), Dạ quang (`highlighter`), nút `+` thêm bút mới, popover chọn màu & độ dày nét.
- **Smart Ink (`✦`):** vẽ tay tự động nhận diện thành hình học động:
  - Điểm (chấm nhỏ), Đoạn thẳng, Đường tròn, Trung điểm (gạch ngang ngắn qua giữa đoạn), Song song (`//`), Vuông góc (`⊥`), Đường tròn ngoại tiếp / nội tiếp.
  - **Scribble-to-Erase:** quẹt zíc-zắc `>= 2` lần đổi hướng để xóa nhanh nét vẽ/điểm/đường đi qua.
  - Bỏ qua hoàn toàn các đối tượng đã `hidden`.
- **Tẩy (`eraser`):** tẩy nét / tẩy pixel / laser pointer.
- **Lasso (`lasso`):** khoanh vùng chọn nét vẽ, sơ đồ, khối LaTeX, đối tượng hình học → đổi màu, nhân bản, di chuyển, xóa, hoặc OCR sang LaTeX.
- **Lớp mực:** `Chính` (`clean`) / `Nháp` (`draft`) + nút ẩn/hiện lớp nháp.

### 3.2. Trụ cột Sơ đồ (`diagram`)
- Hình chữ nhật (`rect`), Hình tròn / Ellipse (`ellipse`), Hình thoi (`diamond`), Mũi tên thông minh tự gắn nút (`arrow`), Đỉnh đồ thị (`node`).

### 3.3. Trụ cột Hình học động (`geo`)
- **Điểm (`pts`):** Điểm tự do (`geo-point`), Trung điểm (`geo-midpoint`), Giao điểm (`geo-intersect`).
- **Đường (`lines`):** Đoạn thẳng (`geo-segment`), Đường thẳng (`geo-line`), Tia (`geo-ray`), Vuông góc (`geo-perp`), Song song (`geo-parallel`), Trung trực (`geo-bisector`), Phân giác (`geo-angle-bisector`), **Đường Simson** (`geo-simson`), **Đường Steiner** (`geo-steiner`), **Đường Euler** (`geo-eulerline`).
- **Đường tròn (`circles`):** Tâm & điểm (`geo-circle`), Ngoại tiếp (`geo-circumcircle`), Nội tiếp (`geo-incircle`), **Bàng tiếp** (`geo-excircle`), **Mixtilinear** (`geo-mixtilinear`), **Đường tròn Pedal** (`geo-pedal`), 9 điểm Euler (`geo-ninepoint`), Hai tiếp tuyến (`geo-tangent`), **Tâm Euler $N$** (`geo-ninepointcenter`), **Trực tâm $H$** (`geo-orthocenter`), **Tâm nội tiếp $I$** (`geo-incenter`).
- **Tam giác (`centers`):** Tâm ngoại tiếp $O$ (`geo-circumcenter`), Trọng tâm $G$ (`geo-centroid`), Điểm Lemoine $K$ (`geo-lemoine`), **Điểm Kosnita** (`geo-kosnita`), **Điểm Feuerbach** (`geo-feuerbach`), **Điểm Anti-Steiner** (`geo-antisteiner`).
- **Nâng cao / Biến hình (`advanced`):**
  - **Đang có:** Nghịch đảo điểm (`geo-invert`), Cực & Đối cực (`geo-polar`), Trục đẳng phương (`geo-radicalaxis`), Phép vị tự (`geo-homothety`), Phép vị tự quay (`geo-spiral`).
  - **Cần bổ sung theo yêu cầu:** Phép đối xứng trục (`geo-reflect-line`), Phép đối xứng tâm (`geo-reflect-point`), Phép vị tự đối xứng (`geo-homothety-reflect`).
- **Đo (`measure`):** Đo độ dài (`geo-measure-len`), Đo góc (`geo-measure-angle`).

### 3.4. Trụ cột Toán & Công thức (`math`)
- Khối LaTeX / MathType (`math`) & Hộp Định lý / Bổ đề / Đề bài / Lời giải (`theorem`).

---

## 4. Camera, Zoom & Tương tác
- **Nam châm hút vừa khít màn hình (`clampCamera`):** khi zoom vào trong khoảng `±4.5%` quanh mức vừa khít chiều rộng khung nhìn (`vw / sheetW`), tự hút khớp đúng 2 bên lề.
- **Thanh tùy chọn đối tượng hình học:** chỉ hiện khi đang ở chế độ `select` hoặc `geo-*`; tự đóng ngay khi chuyển sang bút/tẩy/kéo bảng.

---

## 5. Quy chuẩn UX mới cho Phép Biến Hình (Sẽ triển khai tiếp)
**Không dùng hộp thoại gõ số `prompt`!** Thay bằng đánh dấu trực quan ngay trên hình:
1. **Phép vị tự (trên 1 đường thẳng):**
   - Chọn **Tâm $O$** → chọn **$A$** → máy **tô xanh đoạn/vector $\vec{OA}$** (đánh dấu đã khóa mốc 1).
   - Chọn **$B$** → máy tự nhận diện cùng chiều ($k > 0$) hay ngược chiều ($k < 0$), tô nổi trạng thái đã khóa tỉ số $k = \overline{OB}/\overline{OA}$.
   - Từ đó bấm điểm **$P$** → tự bắn ra ảnh $P'$ ngay lập tức.
2. **Phép vị tự quay:**
   - Chọn **Tâm $O$** → chọn **$A$** (tô xanh $\vec{OA}$) → chọn **$B$** (tô xanh $\vec{OB}$ + khóa tỉ số $OB/OA$ và góc quay $\angle AOB$).
   - Bấm điểm **$P$** → tự bắn ra ảnh $P'$.
3. **Phép đối xứng trục / đối xứng tâm / vị tự đối xứng:** áp dụng cùng nguyên tắc đánh dấu đối tượng chuẩn (trục / tâm) sang màu xanh rồi bấm điểm $P$ để bắn ảnh $P'$.
