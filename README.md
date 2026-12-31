# Lớp Học Tin (v1.0.0)

**Phần mềm quản lý phòng máy & giảng dạy Tin học mạng LAN hiện đại**  
Tác giả & Phát triển: **thanhpv** — Bản quyền © 2026 thanhpv.

---

## Điểm nâng cấp vượt trội so với phiên bản cũ

- **Nền tảng Tauri v2 (Rust + React + TypeScript + Tailwind CSS):** Nhẹ, khởi động tức thì, giao diện đơn giản, hiện đại, hỗ trợ Chế độ Sáng/Tối và màn hình độ phân giải cao.
- **Tối ưu hiệu năng triệt để:**
  - **Không còn polling 100Hz** trên luồng giao diện học sinh — chuyển hoàn toàn sang kiến trúc hướng sự kiện (event-driven).
  - **Không còn quét 254 luồng IP** — dùng 1 socket UDP beacon duy nhất tự nhận diện máy giáo viên trong LAN.
  - **Không còn hook chuột/phím toàn cục chạy thường trực mỗi 3 giây** — chỉ khóa đầu vào theo yêu cầu.
  - **Trình chiếu mượt hơn:** Nén khung hình 1 lần trên lõi Rust (`Arc<Vec<u8>>`) và phát song song không nghẽn cho tất cả máy học sinh.
  - **Bảo mật chuẩn AES-256-GCM:** Thay thế hoàn toàn mã hóa XOR BigInt tự chế và không có telemetry gửi dữ liệu ra ngoài.

## Tính năng Giai đoạn 1 (MVP — Đã hoàn thiện trong mã nguồn)

- **Giám sát phòng máy:** Lưới màn hình trực quan, chọn cỡ thẻ (Nhỏ/Vừa/Lớn), tìm kiếm nhanh, phóng to từng máy, nhận tín hiệu **Giơ tay** từ học sinh.
- **Trình chiếu:** Trình chiếu màn hình giáo viên tới cả lớp hoặc nhóm máy đã chọn, tùy chỉnh FPS & độ phân giải.
- **Điều khiển phòng máy:** Khóa/Mở khóa máy, Chặn/Mở Internet, Mở nhanh trang web/ứng dụng, Nhắn tin tức thời, Tắt/Khởi động lại máy, Wake-on-LAN.
- **Thu & Phát bài:** Phát tệp 1 chạm (`Desktop\TaiLieu_LopHocTin`), thu bài tự động nén ZIP (`Desktop\LopHocTin_ThuBai`).
- **Tích hợp 2 chế độ trong 1 ứng dụng:** Chế độ **Máy Giáo Viên** (có kèm chế độ Demo 12 máy mẫu để thử nghiệm ngay) và chế độ **Máy Học Sinh**.

## Hướng dẫn cài môi trường & Build ra file `.exe` / `.msi`

1. Chạy `scripts\1_cai_moi_truong_build.bat` để tự động cài đặt **Node.js LTS**, **Rust**, và **Visual Studio C++ Build Tools** (chỉ cần chạy 1 lần duy nhất, sau đó mở lại cửa sổ dòng lệnh).
2. Chạy thử bản phát triển: bấm đúp `scripts\2_chay_thu_dev.bat`.
3. Đóng gói file cài đặt `.msi` / `.exe`: bấm đúp `scripts\3_build_file_cai_dat.bat` (kết quả xuất ra tại `src-tauri\target\release\bundle\`).
