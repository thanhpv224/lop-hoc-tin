# Lớp Học Tin (v3.0.4)

**Phần mềm quản lý phòng máy & giảng dạy Tin học mạng LAN hiện đại**  
Tác giả: **Phạm Văn Thành (`thanhpv`)** • SĐT/Zalo: **0962999920** • Đơn vị công tác: **Cty CP Mía Đường Lam Sơn**  
Bản quyền © 2026 Phạm Văn Thành (`thanhpv`). Phần mềm cung cấp **miễn phí cho mục đích giáo dục (phi thương mại)**.

- **Tải bản cài đặt mới nhất (`.msi` / `.exe`):** [GitHub Releases](https://github.com/thanhpv224/lop-hoc-tin/releases)

---

## Điểm nổi bật về kiến trúc & hiệu năng

- **Nền tảng Tauri v2 (Rust + React + TypeScript + Tailwind CSS):** Gọn nhẹ (~10 MB), khởi động tức thì, giao diện Ribbon chuẩn Excel tinh gọn (3 tab chính + Trợ giúp `F1`), hỗ trợ Sáng/Tối, hình nền mờ Trống đồng Đông Sơn & Bản đồ Việt Nam.
- **Tự động mở toàn màn hình & Chống tắt màn hình / ngủ đông:** Sử dụng trực tiếp Win32 API (`SetThreadExecutionState`), giữ màn hình luôn sáng và ngăn Sleep/Hibernate với **0% CPU**.
- **Gợi ý mô tả thông minh (ScreenTip 5 giây):** Dừng chuột quá 5 giây trên bất kỳ nút công cụ nào sẽ tự hiển thị mô tả ngắn gọn chức năng của nút đó.
- **Kết nối LAN nhanh & bảo mật AES-256-GCM:** Tự động dò IP Máy Giáo Viên qua UDP đa card mạng (Multi-NIC), mở cổng Firewall 1 chạm, mã hóa toàn bộ lưu lượng mạng LAN chuẩn AES-256-GCM.
- **Hiệu năng tối ưu tuyệt đối:**
  - Kiến trúc hướng sự kiện (event-driven), không polling 100Hz.
  - Trình chiếu nén khung hình 1 lần trên lõi Rust (`Arc<Vec<u8>>`) phát song song không nghẽn, tự thoát an toàn khi dừng chiếu.
  - Khóa chuột/bàn phím chỉ kích hoạt hook khi cần (0% tài nguyên nền khi mở khóa).

---

## Danh sách tính năng đầy đủ (v3.0.4)

### 1. Giám sát & Điều khiển phòng máy
- **Giám sát trực tiếp thông minh:** Lưới màn hình thu nhỏ toàn phòng máy, **hiển thị trực tiếp tên ứng dụng học sinh đang mở** (Word, Excel, Chrome, Scratch, Paint...) ngay trên từng thẻ máy, 3 nút biểu tượng thao tác nhanh (Nhắn tin / Khóa chuột phím / Mở chuột phím), tùy chỉnh cỡ thẻ, tìm kiếm nhanh, **chụp ảnh minh chứng Full HD** lưu về `Desktop\MinhChung_LopHocTin`, và cảnh báo bằng âm thanh khi có máy bị ngắt kết nối đột ngột.
- **Xem HD, Điều khiển từ xa Full HD & Quản lý Ứng dụng đang chạy:** Truyền hình ảnh sắc nét **1920px (JPEG q90, lọc CatmullRom)**, con trỏ chuột mũi tên chuẩn Windows, hỗ trợ điều khiển mượt ngay cả trong **Task Manager / cửa sổ quyền Admin** (nhờ Windows Manifest `highestAvailable` + Task Scheduler quyền cao), và có cửa sổ **Ứng dụng HS** cho phép xem toàn bộ ứng dụng/tiến trình đang chạy kèm RAM và **Tắt ngay từ xa** từng ứng dụng.
- **Trình chiếu 2 chiều (Giáo viên ↔ Học sinh mẫu):** Phát màn hình máy giáo viên tới cả lớp, hoặc bấm **Chiếu máy HS** để chiếu trực tiếp màn hình Full HD của 1 học sinh làm bài mẫu lên toàn bộ các máy còn lại trong phòng.
- **Dọn ứng dụng cuối tiết (1 chạm):** Đóng sạch các ứng dụng thực hành đang mở (Word, Excel, Paint, Chrome, Scratch...) để chuẩn bị phòng máy cho tiết học tiếp theo.
- **Khóa máy & Khóa chuột/bàn phím:**
  - *Khóa máy*: phủ màn hình chờ hiện đại có đồng hồ số lớn.
  - *Khóa chuột phím*: giữ nguyên màn hình bài học nhưng đóng băng chuột & bàn phím để học sinh tập trung nghe giảng.
- **Chặn/Mở Internet & Chặn Web/App (Game):**
  - Ngắt Internet toàn cục nhưng vẫn giữ mạng LAN phòng máy.
  - **Chặn Web & App**: có sẵn danh sách mẫu mạng xã hội (`facebook.com`, `tiktok.com`, `youtube.com`...), 13 trang web chơi game online (`poki.com`, `crazygames.com`, `gamevui.vn`, `y8.com`, `roblox.com`...), game/phần mềm PC (`Roblox`, `Minecraft`, `Liên Minh`, `Valorant`, `Steam`, `Garena`, `BlueStacks`, `LDPlayer`, `Zalo`, `Discord`...) và danh sách **Được phép dùng** (`OLM`, `VioEdu`, `Scratch`, `Code.org`, `Word`, `Excel`, `VS Code`...) luôn được bảo vệ ưu tiên.
- **Điều khiển thiết bị & Nguồn máy:** Tắt/Bật loa, **Mở nhanh phần mềm & web** (có sẵn 18 mẫu Office, Chrome/Edge/Firefox, Paint, Notepad, VS Code... và cho phép tự thêm/lưu dùng cho lần sau), Nhắn tin tức thời, **Quả chuông thông báo nhấp nháy** cạnh Trợ giúp khi học sinh gửi tin nhắn/báo lỗi, **Bật máy qua mạng LAN (Wake-on-LAN)** tự lưu địa chỉ MAC, Tắt máy / Khởi động lại hàng loạt.

### 2. Học tập, Kiểm tra & Tài liệu - Bài Tập
- **Soạn giáo án AI (Công văn 5512):** Tích hợp Gemini AI soạn giáo án tự động và xuất thẳng tệp **Word (`.docx`)** & **PowerPoint (`.pptx`)** thuần Rust (không cần cài MS Office).
- **Kiểm tra định kỳ chuẩn Công văn 7991, Phòng thi an toàn & Bảng điểm tổng hợp:** Quản lý ngân hàng câu hỏi, sinh câu hỏi bằng AI, xuất Đề + Ma trận đặc tả + Đáp án chuẩn CV 7991 (`.docx`), tổ chức **Thi LAN trực tiếp** có **tự động trộn câu hỏi & đáp án riêng cho từng máy** + **Chế độ Phòng thi an toàn** (chống copy, cảnh báo rời cửa sổ thi), và **Bảng điểm đánh giá quá trình** tự tổng hợp chuyên cần, điểm thi, sao thưởng, bài nộp — xuất Excel cho SMAS/VnEdu.
- **Kho Trò chơi học tập & Tương tác lớp học:** Trò chơi đố vui Tin học LAN có bảng xếp hạng, **Gọi ngẫu nhiên 4 kiểu hoạt họa đồng bộ lên toàn bộ màn hình học sinh** (*Vòng quay may mắn*, *Đua tên lửa*, *Máy quay số*, *Lật thẻ bí ẩn*), **Đặt đồng hồ đếm ngược giờ thực hành**, **Ghim liên kết học tập**, **Tặng sao khen thưởng (⭐)** và **Hộp thư Hỏi đáp & Báo lỗi máy** từ học sinh.
- **Tài liệu - Bài Tập (hỗ trợ chuẩn cả Desktop OneDrive):**
  - **Tạo thư mục HS**: tạo đồng loạt `Desktop\Tài liệu học` và `Desktop\Bài tập HS làm` trên máy học sinh.
  - **Gửi → Tài liệu học**: gửi tệp mã hóa trực tiếp vào `Desktop\Tài liệu học` của học sinh.
  - **Thu ← Bài tập HS làm**: tự động thu bài về **`Desktop\Bài tập HS làm\<Lớp - Ca>\<Tên máy - Tên HS>`** trên máy giáo viên (tự tạo thư mục nếu chưa có), kèm nút **Mở thư mục thu bài** 1 chạm.

### 3. Quản lý Lớp học, Chia ca thực hành, Nhiều Giáo viên & Sổ phòng máy
- **Nhiều Giáo viên dùng chung 1 phòng máy:** Quản lý danh sách giáo viên, gán lớp phụ trách, chọn nhanh Giáo viên đang trực trên thanh công cụ.
- **Quản lý Lớp & Nhập nhanh từ Excel/CSV:** Lưu dữ liệu bền vững (có Sao lưu/Khôi phục `.json`), hỗ trợ **Dán trực tiếp cột Họ tên từ Excel / SMAS / VnEdu**, nhập/xuất Excel CSV chuẩn tiếng Việt.
- **Chia ca / Nhóm thực hành & Xếp máy tự động:** Hỗ trợ xếp **1 HS/máy** hoặc **2 HS ngồi chung 1 máy**, chia tự động thành **2–3 Ca/Nhóm** (`Ca 1`, `Ca 2`, `Nhóm 1`, `Nhóm 2`...) với số máy độc lập từ `MAY-01`; lưới giám sát, sơ đồ phòng máy và thư mục thu bài tự động cập nhật theo Lớp & Ca đang chọn.
- **Điểm danh 2 chế độ (Tự động LAN & Trực tiếp trên máy học sinh) + Sổ sử dụng phòng máy:** Nút **Điểm danh** bố trí ngay ngoài màn hình chính — hỗ trợ điểm danh tự động 1 chạm theo máy Online LAN hoặc gửi **Phiếu Điểm Danh** lên màn hình máy học sinh để các em tự xác nhận họ tên & có mặt theo thời gian thực, lưu lịch sử và **Xuất Sổ sử dụng phòng máy ra Excel (`.csv`)**.
- **Lưu dữ liệu bền vững `%APPDATA%` & Bảng theo dõi Bảo trì thiết bị:** Toàn bộ dữ liệu lớp học, điểm danh, bảng điểm và phiếu bảo trì tự lưu an toàn tại `%APPDATA%\vn.thanhpv.lophoc-tin\data\` (không mất khi dọn bộ nhớ tạm); tự động tổng hợp báo lỗi phần cứng từ học sinh vào **Bảng theo dõi Bảo trì máy** (*Chờ sửa / Đã sửa*) và xuất báo cáo Excel.
- **Sơ đồ phòng máy trực quan:** Hỗ trợ bố cục **Lưới (Hàng × Cột)** và **Vòng cung chữ U** (tùy chỉnh số máy từng cạnh Trái / Đáy / Phải).

### 4. Bàn học số hiện đại trên Máy Học Sinh
- **Tự động chạy cùng Windows & Ẩn khay hệ thống (System Tray):** Cơ chế tự khởi chạy 2 lớp (Registry + Task Scheduler watchdog), chống tắt trái phép và yêu cầu mật khẩu đối chiếu trực tiếp với Máy Giáo Viên để ngắt kết nối hoặc chuyển về chế độ Giáo viên.
- **Giao diện Bàn học số thân thiện:** Ẩn cấu hình kỹ thuật vào nút Cài đặt có khóa GV; gồm khu vực mở nhanh `Tài liệu học`, `Bài tập HS làm`, **Nộp bài ngay cho GV (1 chạm)**, Liên kết học tập GV ghim, Đồng hồ đếm ngược, Giơ tay thông minh (*Xin hỏi bài* / *Đã làm xong*), **Báo lỗi phần cứng máy tính 1 chạm** và **Hộp thư Hỏi đáp 2 chiều với Giáo viên**.

### 5. Bản quyền miễn phí & Cập nhật thông minh
- **Chính sách bản quyền phi thương mại:** Dùng thử đầy đủ 7 ngày; gửi Mã máy (`LHT-XXXX-XXXX-XXXX`) tới Zalo **0962999920 (Phạm Văn Thành)** để nhận mã mở khóa `LHTKEY` (chữ ký số Ed25519) miễn phí.
- **Tự động kích hoạt máy học sinh theo Máy Giáo Viên:** Chỉ cần kích hoạt duy nhất Máy Giáo Viên — toàn bộ máy học sinh khi kết nối vào phòng máy sẽ tự động được kích hoạt bản quyền (có nút **Kích hoạt máy HS** 1 chạm, chỉ có hiệu lực ở chế độ Học sinh).
- **Cập nhật 3 cách linh hoạt:** Cập nhật Online từ GitHub (có chữ ký số), **Cập nhật tất cả máy học sinh từ máy chủ** đồng loạt, hoặc **Đẩy tệp cập nhật qua LAN** (khi máy học sinh không có Internet).

---

## Hướng dẫn cài đặt & Build từ mã nguồn

- **Người dùng cuối:** Chỉ cần tải tệp `.msi` tại trang [Releases](https://github.com/thanhpv224/lop-hoc-tin/releases), bấm cài đặt và chọn vai trò **Máy Giáo Viên** hoặc **Máy Học Sinh** ở lần chạy đầu tiên.
- **Lập trình viên build cục bộ:**
  1. Chạy `scripts\1_cai_moi_truong_build.bat` để cài **Node.js LTS**, **Rust**, và **Visual Studio C++ Build Tools** (chỉ cần 1 lần).
  2. Chạy thử bản phát triển: `scripts\2_chay_thu_dev.bat`.
  3. Đóng gói `.msi` / `.exe`: `scripts\3_build_file_cai_dat.bat` (xuất tại `src-tauri\target\release\bundle\`).
