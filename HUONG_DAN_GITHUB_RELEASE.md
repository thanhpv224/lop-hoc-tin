# Hướng Dẫn Kết Nối GitHub & Tự Động Đóng Gói Cập Nhật (Lớp Học Tin — thanhpv)

Nhờ có sẵn workflow `.github/workflows/release.yml`, bạn **không cần tự build `.msi` nặng máy** — mỗi khi đẩy 1 phiên bản mới lên GitHub, máy chủ Windows của GitHub sẽ **tự biên dịch, ký số bảo mật Ed25519 và xuất sẵn bộ cài `.msi`, `.exe` và `latest.json`** để phần mềm tự cập nhật cho người dùng!

---

## Bước 1: Tạo kho lưu trữ (Repository) trên GitHub
1. Đăng nhập GitHub của bạn và tạo 1 repository mới (nên đặt tên là `lop-hoc-tin`, chế độ **Public** để người dùng tải cập nhật không cần đăng nhập).
2. Mở tệp `src-tauri/tauri.conf.json`, tìm dòng:
   ```json
   "https://github.com/YOUR_GITHUB_USERNAME/lop-hoc-tin/releases/latest/download/latest.json"
   ```
   → Thay `YOUR_GITHUB_USERNAME` bằng tên tài khoản GitHub của bạn (ví dụ: `thanhpv`).

## Bước 2: Tạo cặp khóa ký số Ed25519 (chỉ làm 1 lần duy nhất)
Sau khi cài môi trường (`scripts\1_cai_moi_truong_build.bat`), mở Terminal trong thư mục `lop-hoc-tin` và chạy:
```bat
npm run tauri signer generate -- -w "%USERPROFILE%\.tauri\lop-hoc-tin.key"
```
- Nhập mật khẩu bảo vệ khóa (ghi nhớ để dùng ở Bước 3).
- Lệnh sẽ sinh ra 2 tệp:
  1. `lop-hoc-tin.key.pub` (**Public Key**): Copy toàn bộ nội dung dán vào trường `"pubkey"` trong `src-tauri/tauri.conf.json`.
  2. `lop-hoc-tin.key` (**Private Key — tuyệt đối không đẩy lên GitHub!**): Dùng ở Bước 3.

## Bước 3: Thêm 2 biến bí mật (Secrets) vào GitHub
Trên trang GitHub repository của bạn, vào **Settings → Secrets and variables → Actions → New repository secret**, thêm 2 mục:
1. `TAURI_SIGNING_PRIVATE_KEY`: Dán toàn bộ nội dung tệp `lop-hoc-tin.key`.
2. `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: Nhập mật khẩu bạn đặt ở Bước 2 (nếu không đặt mật khẩu thì để trống).

## Bước 4: Đẩy mã nguồn & Phát hành phiên bản mới (v1.0.0, v1.1.0...)
Mỗi khi bạn muốn phát hành phiên bản mới:
1. Tăng số `"version"` trong `package.json` và `src-tauri/tauri.conf.json` (ví dụ `1.0.0` → `1.1.0`).
2. Chạy lệnh đẩy mã nguồn và gắn nhãn phiên bản:
   ```bat
   git init
   git add .
   git commit -m "Release v1.0.0 - Lop Hoc Tin by thanhpv"
   git branch -M main
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/lop-hoc-tin.git
   git push -u origin main
   git tag v1.0.0
   git push origin v1.0.0
   ```
3. Vào tab **Actions** trên GitHub, chờ ~5–8 phút là xong! Mục **Releases** sẽ tự có file `.msi`, `.exe` và `latest.json`. Từ đó mọi máy cài **Lớp Học Tin** sẽ tự nhận bản cập nhật mới!
