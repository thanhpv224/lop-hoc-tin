// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin v3.0 — Trung tâm Trợ giúp theo 3 nhóm Ribbon mới, kèm Mẹo dùng thông minh & Minh họa trực quan

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Monitor,
  Phone,
  Search,
  Settings,
  Shield,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";

interface HelpModalProps {
  onClose: () => void;
}

interface GuideStep {
  heading: string;
  badges?: string[];
  detail: string;
  tip?: string;
}

interface GuideSection {
  id: string;
  title: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
  summary: string;
  diagram?: string[];
  steps: GuideStep[];
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "overview",
    title: "1. Tổng quan & Thiết lập nhanh",
    icon: Sparkles,
    accent: "text-blue-600",
    summary: "Cài đặt lần đầu, tự động kết nối LAN mã hóa AES-256-GCM và các tiện ích thông minh mới trên v3.0.",
    diagram: [
      "🖥️ Máy Giáo Viên (Phát tín hiệu LAN)",
      "⇄ Mã hóa AES-256-GCM (TCP 5600 / UDP 5601) ⇄",
      "💻 Toàn bộ Máy Học Sinh (Tự dò IP & kết nối)",
    ],
    steps: [
      {
        heading: "Cài đặt 2 vai trò trong 1 bộ cài duy nhất",
        badges: ["Máy Giáo Viên", "Máy Học Sinh"],
        detail:
          "Khi mở phần mềm lần đầu sau khi cài file .msi, chọn đúng vai trò: 'Máy Giáo Viên' (đầy đủ toàn bộ chức năng điều khiển) hoặc 'Máy Học Sinh' (giao diện Bàn học số gọn nhẹ, tự động ẩn vào Khay hệ thống và tự chạy cùng Windows).",
        tip: "Đặt cùng một 'Mật khẩu phòng máy' trên Máy Giáo Viên và các Máy Học Sinh. Nếu để trống ô IP trên máy học sinh, phần mềm sẽ tự động tìm thấy Máy Giáo Viên trong cùng mạng LAN.",
      },
      {
        heading: "Gợi ý mô tả sau 5 giây (ScreenTip) & Co giãn thông minh",
        badges: ["Dừng chuột 5 giây", "Tự mở toàn màn hình", "Chống ngủ đông"],
        detail:
          "• Quên chức năng của bất kỳ nút nào trên thanh Ribbon? Chỉ cần đưa chuột dừng yên trên nút đó 5 giây — hộp giải thích ngắn gọn sẽ tự hiện ra.\n• Phần mềm tự động mở toàn màn hình và giữ màn hình luôn sáng (chống tắt màn hình & chống ngủ đông) suốt tiết học mà không tốn CPU.",
        tip: "Nhấn phím F1 bất cứ lúc nào trên Máy Giáo Viên để mở nhanh Trung tâm Trợ giúp này.",
      },
    ],
  },
  {
    id: "tab_monitor",
    title: "2. Tab Giám sát & Điều khiển",
    icon: Shield,
    accent: "text-teal-600",
    summary: "Toàn bộ công cụ quan sát, trình chiếu 2 chiều, điều khiển Full HD, điểm danh, chặn Web/Game và quản lý nguồn máy.",
    diagram: [
      "Nhóm Giám sát (7 nút)",
      "→",
      "Nhóm Điều khiển & Liên lạc (11 nút)",
      "→",
      "Nhóm Nguồn máy (3 nút)",
    ],
    steps: [
      {
        heading: "Giám sát thông minh, Nhãn ứng dụng & 3 nút nhanh trên từng thẻ máy",
        badges: ["Giám sát", "Ứng dụng đang mở", "3 nút icon nhanh"],
        detail:
          "• Góc dưới trái mỗi thẻ máy tự động hiển thị tên phần mềm học sinh đang mở (Word, Excel, Chrome, Scratch, Paint...).\n• Ngay thanh dưới mỗi thẻ máy có sẵn 3 nút biểu tượng thao tác 1 chạm cho riêng máy đó: Nhắn tin riêng (tím), Khóa chuột phím (cam), Mở chuột phím (xanh ngọc).\n• Bấm đúp vào bất kỳ thẻ máy nào để mở cửa sổ Xem HD Full HD 1080p.",
        tip: "Nếu chưa tick chọn máy nào, mọi lệnh (Khóa máy, Trình chiếu, Mở nhanh...) sẽ áp dụng cho TẤT CẢ máy đang Online. Muốn tác động riêng vài máy, chỉ cần click chọn các thẻ máy đó trước.",
      },
      {
        heading: "Trình chiếu 2 chiều: Màn hình Giáo viên & Chiếu máy Học sinh mẫu",
        badges: ["Trình chiếu", "Chiếu máy HS"],
        detail:
          "• Trình chiếu: Phát màn hình Máy Giáo Viên tới toàn lớp (thoát sạch ngay khi bấm Dừng chiếu).\n• Chiếu máy HS: Chọn 1 học sinh làm bài đẹp (hoặc mắc lỗi điển hình cần chữa chung) → bấm 'Chiếu máy HS' (hoặc nút 'Chiếu lên cả lớp' trong cửa sổ Xem HD) để phát trực tiếp màn hình bạn đó lên toàn bộ phòng máy.",
        tip: "Rất hiệu quả khi dạy Scratch, Word, Excel hoặc Python — giúp học sinh tự tin thuyết trình bài làm của mình ngay tại chỗ ngồi.",
      },
      {
        heading: "Điều khiển từ xa Full HD (kể cả Task Manager), Chụp minh chứng & Ứng dụng HS",
        badges: ["Điều khiển máy", "Ứng dụng HS", "Chụp minh chứng"],
        detail:
          "• Điều khiển máy: Điều khiển trực tiếp chuột (con trỏ mũi tên chuẩn) và bàn phím tiếng Việt ở độ nét Full HD 1920px, hoạt động mượt cả bên trong Task Manager / cửa sổ quyền Admin.\n• Ứng dụng HS: Xem toàn bộ danh sách ứng dụng & tiến trình đang chạy kèm dung lượng RAM trên máy học sinh và bấm 'Tắt ngay' từ xa.\n• Chụp minh chứng: Trong cửa sổ Xem HD, bấm 'Chụp minh chứng' để lưu ảnh sắc nét vào Desktop\\MinhChung_LopHocTin.",
        tip: "Khi đang điều khiển từ xa, nhấn Shift + Esc để thoát chế độ điều khiển nhanh; dùng sẵn các nút Ctrl+C, Ctrl+V, Alt+Tab, Win trên thanh tiêu đề nếu cần gửi phím tắt.",
      },
      {
        heading: "Điểm danh 2 chế độ ngay bên ngoài màn hình chính",
        badges: ["Điểm danh LAN", "Phiếu điểm danh trên máy HS", "Xuất Excel"],
        detail:
          "Bấm nút 'Điểm danh' (ở tab Giám sát & Điều khiển hoặc trên thanh trạng thái màu xanh):\n• Cách 1 (Tự động LAN): 1 chạm tự đánh dấu Có mặt cho các máy đang bật.\n• Cách 2 (Trên máy HS): Bấm 'Gửi phiếu HS' để hiện Phiếu Điểm Danh trên màn hình học sinh cho các em tự nhập/xác nhận họ tên & có mặt theo thời gian thực → Lưu vào Sổ phòng máy & Xuất Excel (.csv).",
        tip: "Cách 2 cực kỳ hữu ích khi phòng máy chưa kịp nhập danh sách lớp hoặc có 2 học sinh ngồi chung 1 máy (các em tự ghi tên bạn ngồi cùng vào ô Ghi chú).",
      },
      {
        heading: "Khóa máy, Khóa chuột phím, Chặn Web & App (Game), Mở nhanh & Dọn ứng dụng",
        badges: ["Khóa chuột phím", "Chặn Web & App", "Mở nhanh", "Dọn ứng dụng"],
        detail:
          "• Khóa chuột phím: Giữ nguyên màn hình bài học đang mở nhưng đóng băng chuột/phím để học sinh tập trung nghe giảng.\n• Chặn Web & App: Có sẵn danh sách mẫu mạng xã hội, 13 trang chơi game online (Poki, CrazyGames, GameVui, Y8, Roblox...), game PC (Minecraft, Liên Minh, Valorant, BlueStacks...) và danh sách Được phép dùng (OLM, VioEdu, Scratch, Word, Excel...) luôn được bảo vệ ưu tiên.\n• Mở nhanh: Liệt kê sẵn 18 phần mềm Office, Trình duyệt, Paint, Notepad, VS Code... bấm 1 chạm mở ngay, cho phép tự thêm và lưu dùng lâu dài.\n• Dọn ứng dụng: Cuối tiết bấm 1 lần đóng sạch toàn bộ ứng dụng học sinh đang mở để sẵn sàng cho lớp sau.",
        tip: "Đầu giờ bấm 'Bật máy (LAN)' (Wake-on-LAN) để đánh thức cả phòng máy chỉ với 1 cú click; cuối buổi bấm 'Tắt máy' đồng loạt.",
      },
    ],
  },
  {
    id: "tab_learning",
    title: "3. Tab Học tập & Tài liệu",
    icon: GraduationCap,
    accent: "text-emerald-600",
    summary: "Soạn giáo án AI CV 5512, Thi LAN an toàn trộn đề, Bảng điểm Excel, Gọi ngẫu nhiên 4 hoạt họa, Đồng hồ, Tặng sao & Thu phát bài.",
    diagram: [
      "Soạn giảng & Kiểm tra (5 nút)",
      "→",
      "Tương tác lớp học (5 nút)",
      "→",
      "Tài liệu - Bài Tập Desktop (4 nút)",
    ],
    steps: [
      {
        heading: "Soạn giáo án AI (CV 5512) & Xuất thẳng Word / PowerPoint",
        badges: ["Soạn giáo án AI", "Xuất .docx", "Xuất .pptx"],
        detail:
          "Nhập Gemini API Key miễn phí (lấy tại aistudio.google.com), chọn Cấp/Lớp, Bộ sách và Tên bài → AI tự soạn giáo án chuẩn CV 5512 và xuất thẳng tệp Word (.docx) hoặc bộ slide PowerPoint (.pptx) về Desktop\\LopHocTin_GiaoAn mà không cần cài MS Office.",
        tip: "API Key được lưu tự động sau lần nhập đầu tiên. Anh có thể chỉnh sửa trực tiếp nội dung ngay trong khung xem trước rồi mới bấm xuất Word/PowerPoint.",
      },
      {
        heading: "Đề CV 7991, Thi LAN Phòng thi an toàn (Trộn đề) & Bảng điểm lớp",
        badges: ["Thi LAN trực tiếp", "Phòng thi an toàn", "Trộn đề", "Bảng điểm lớp"],
        detail:
          "• Đề CV 7991: Xuất Đề kiểm tra + Ma trận đặc tả + Đáp án chuẩn Công văn 7991 (.docx).\n• Thi LAN trực tiếp: Tick chọn 'Trộn câu hỏi & đáp án riêng cho từng máy' (mỗi máy 1 mã đề chống nhìn bài) và 'Phòng thi an toàn' (chống copy, tự báo cảnh báo lên chuông Máy Giáo Viên nếu học sinh rời cửa sổ thi).\n• Bảng điểm lớp: Tự động tổng hợp Chuyên cần, Điểm Thi LAN, Sao khen thưởng (⭐) và Bài thực hành đã nộp → Xuất Excel (.csv) nhập thẳng vào SMAS / VnEdu.",
        tip: "Trong Ngân hàng câu hỏi, anh có thể bấm 'Tạo 3 câu bằng Gemini AI' để làm giàu kho câu hỏi theo từng chủ đề chỉ trong vài giây.",
      },
      {
        heading: "Gọi ngẫu nhiên 4 kiểu hoạt họa đồng bộ & Tương tác lớp học",
        badges: ["Gọi ngẫu nhiên 4 kiểu", "Giờ & Ghim link", "Tặng sao HS", "Chuông Hộp thư"],
        detail:
          "• Gọi ngẫu nhiên: Chọn 1 trong 4 hoạt họa (🎡 Vòng quay may mắn, 🚀 Đua tên lửa, 🎰 Máy quay số, 🎁 Lật thẻ bí ẩn) chạy đồng bộ 60 FPS trên toàn bộ màn hình học sinh kèm pháo giấy và băng rôn vàng trên máy bạn được chọn.\n• Giờ & Ghim link: Chạy đồng hồ đếm ngược bài thực hành (nhắc chuông khi còn 3 phút) và ghim sẵn các đường link học tập thành nút bấm to trên Bàn học số của HS.\n• Tặng sao HS (⭐): Khen thưởng học sinh làm bài nhanh/tốt, tự cộng vào Bảng điểm.\n• Quả chuông nhấp nháy cạnh Trợ giúp (F1): Báo ngay khi học sinh nhắn hỏi riêng hoặc báo lỗi máy tính.",
        tip: "Bấm trực tiếp vào quả chuông đỏ nhấp nháy ở thanh trên cùng từ bất kỳ tab nào để mở Hộp thư và trả lời riêng cho từng học sinh.",
      },
      {
        heading: "Tạo thư mục HS, Gửi Tài liệu & Thu bài tự động theo Lớp / Ca",
        badges: ["Tạo thư mục HS", "Gửi → Tài liệu học", "Thu ← Bài tập HS làm"],
        detail:
          "• Tạo thư mục HS: Tạo sẵn 2 thư mục Desktop\\Tài liệu học và Desktop\\Bài tập HS làm trên tất cả máy học sinh (hỗ trợ chuẩn cả máy bật OneDrive Desktop).\n• Gửi → Tài liệu học: Gửi tệp mẫu (.docx, .sb3, .py, ảnh...) mã hóa thẳng vào Desktop\\Tài liệu học.\n• Thu ← Bài tập HS làm: Tự động tạo thư mục và giải nén gọn bài của học sinh về Desktop\\Bài tập HS làm\\Lop_<TênLớp - Ca>\\<Tên máy - Tên HS> trên máy giáo viên.",
        tip: "Luôn chọn đúng 'Lớp' và 'Ca' trên thanh trạng thái màu xanh trước khi bấm Thu bài để bài của các lớp dạy liên tiếp không bao giờ bị trộn lẫn.",
      },
    ],
  },
  {
    id: "tab_system",
    title: "4. Tab Hệ thống & Cài đặt",
    icon: Settings,
    accent: "text-pink-600",
    summary: "Cấu hình phòng máy, quản lý Lớp học / Chia ca / Nhiều Giáo viên, Sơ đồ phòng, Bảo trì thiết bị, Bản quyền & Cập nhật đồng loạt.",
    diagram: [
      "Phòng máy • Lớp học & Ca • Sơ đồ phòng • Firewall • Bảo trì • Chuyển Máy HS",
      "|",
      "Cập nhật • Bản quyền • Kích hoạt máy HS",
    ],
    steps: [
      {
        heading: "Quản lý Lớp học, Chia ca thực hành & Nhiều Giáo viên dùng chung phòng",
        badges: ["Lớp học & Ca", "Dán từ Excel", "Chia Ca/Nhóm", "Nhiều Giáo viên"],
        detail:
          "• Nhiều Giáo viên: Thêm tất cả thầy/cô cùng dạy phòng máy; chọn nhanh Giáo viên đang trực trên thanh màu xanh.\n• Nhập danh sách siêu nhanh: Copy cột Họ tên từ Excel / SMAS / VnEdu rồi bấm 'Dán từ Excel' để nhập cả lớp trong 2 giây.\n• Chia ca & Xếp máy: Bấm 'Chia tự động' để tách thành 2–3 Ca/Nhóm (tự đánh số máy từ MAY-01 độc lập cho mỗi ca) hoặc xếp 1 HS / 2 HS chung 1 máy.\n• Dữ liệu tự động lưu bền vững tại %APPDATA% (không mất khi cài lại/dọn rác) và có nút Sao lưu / Khôi phục .json.",
        tip: "Khi đổi Lớp & Ca trên thanh màu xanh, tên học sinh trên lưới giám sát, Sơ đồ phòng máy, Gọi ngẫu nhiên và thư mục Thu bài tự động đổi theo ngay lập tức.",
      },
      {
        heading: "Phòng máy & Mật khẩu, Sơ đồ phòng, Bảo trì máy & Chuyển Máy HS",
        badges: ["Hiện/Ẩn mật khẩu", "Sơ đồ Lưới / Chữ U", "Bảo trì máy", "Chuyển Máy HS"],
        detail:
          "• Phòng máy: Cấu hình tên phòng, cổng TCP, mật khẩu phòng máy & mật khẩu chuyển đổi (có nút con mắt Hiện/Ẩn mật khẩu), nút 'Mở Firewall' 1 chạm.\n• Sơ đồ phòng: Bố trí theo kiểu Lưới (Hàng × Cột) hoặc Vòng cung chữ U (Cạnh trái / Đáy / Phải).\n• Bảo trì máy: Tự động tổng hợp mọi báo lỗi phần cứng (chuột, phím, mạng...) do học sinh gửi lên thành danh sách Chờ sửa / Đã sửa và xuất Excel.\n• Chuyển Máy HS: Chuyển nhanh máy hiện tại sang chế độ Học sinh (có hộp thoại xác nhận).",
        tip: "Mỗi nút cài đặt đều mở thành cửa sổ độc lập gọn gàng, không còn tab lồng nhau gây rối.",
      },
      {
        heading: "Bản quyền miễn phí (Tự kích hoạt máy HS theo Máy GV) & Cập nhật đồng loạt",
        badges: ["Kích hoạt máy HS", "Cập nhật từ máy chủ", "Đẩy qua LAN"],
        detail:
          "• Bản quyền: Mỗi máy dùng thử 7 ngày. Gửi Mã máy (LHT-XXXX-XXXX-XXXX) của Máy Giáo Viên qua Zalo 0962999920 để nhận mã LHTKEY miễn phí (phi thương mại). Khi Máy Giáo Viên đã kích hoạt, toàn bộ Máy Học Sinh kết nối vào sẽ TỰ ĐỘNG được kích hoạt theo Máy Giáo Viên (hoặc bấm nút 'Kích hoạt máy HS').\n• Cập nhật: Chọn 'Kiểm tra bản mới (GitHub)' cho Máy Giáo Viên, sau đó bấm 'Cập nhật tất cả máy học sinh từ máy chủ' để cả phòng máy tự tải và nâng cấp đồng loạt (hoặc 'Đẩy qua LAN' nếu máy HS bị chặn Internet).",
        tip: "Chỉ cần xin mã kích hoạt cho duy nhất Máy Giáo Viên — tiết kiệm thời gian cho cả phòng 40–50 máy học sinh!",
      },
    ],
  },
  {
    id: "student_mode",
    title: "5. Bàn học số Máy Học Sinh",
    icon: Monitor,
    accent: "text-indigo-600",
    summary: "Giao diện học tập hiện đại, nộp bài 1 chạm, hỏi đáp 2 chiều, báo lỗi máy và chống tắt trái phép.",
    steps: [
      {
        heading: "Tài liệu & Nộp bài 1 chạm + Liên kết học tập nhanh",
        badges: ["Mở Tài liệu học", "Mở Bài tập HS làm", "Nộp bài ngay"],
        detail:
          "Học sinh mở nhanh thư mục bài giảng, thư mục làm bài trên Desktop và chủ động bấm 'Nộp bài ngay cho GV' khi làm xong (hiện dấu tích xác nhận giờ nộp và số tệp). Các trang web giáo viên ghim hiện thành nút bấm lớn giúp học sinh Tiểu học/THCS mở dễ dàng không cần gõ địa chỉ.",
        tip: "Các ô cấu hình kỹ thuật (IP, Mật khẩu) được giấu gọn trong nút Cài đặt có khóa mật khẩu Giáo viên để học sinh không táy máy sửa nhầm.",
      },
      {
        heading: "Hỏi đáp 2 chiều, Giơ tay thông minh, Báo lỗi máy & Chống tắt trái phép",
        badges: ["Hộp thư 2 chiều", "Báo lỗi máy", "Tự chạy 2 lớp"],
        detail:
          "• Toàn bộ tin nhắn giáo viên gửi được lưu lại thành lịch sử suốt tiết học; học sinh có thể nhắn hỏi riêng giáo viên.\n• Nút Giơ tay thông minh (*Xin hỏi bài* / *Em đã làm xong*) và nút *Báo lỗi máy tính* gửi trực tiếp về chuông thông báo và Bảng Bảo trì của Giáo viên.\n• Máy học sinh tự chạy 2 lớp cùng Windows (Registry + Task Scheduler quyền cao), ẩn gọn vào khay hệ thống và yêu cầu mật khẩu đối chiếu trực tiếp với Máy Giáo Viên để ngắt kết nối.",
        tip: "Khi có hoạt động mới (Trình chiếu, Thi LAN, Gọi ngẫu nhiên, Phiếu điểm danh, Tin nhắn), cửa sổ Máy Học Sinh sẽ tự động bật sáng toàn màn hình dù đang thu gọn dưới khay hệ thống.",
      },
    ],
  },
  {
    id: "tips_troubleshoot",
    title: "6. Quy trình mẫu 1 tiết học & Xử lý sự cố",
    icon: Wrench,
    accent: "text-amber-600",
    summary: "Gợi ý quy trình vận hành phòng máy 45 phút cực nhàn và cách xử lý nhanh các lỗi mạng thường gặp.",
    steps: [
      {
        heading: "Gợi ý quy trình vận hành thông minh cho 1 tiết thực hành 45 phút",
        badges: ["Đầu giờ (2 phút)", "Giảng bài", "Thực hành", "Cuối giờ (2 phút)"],
        detail:
          "1. Đầu giờ: Chọn Giáo viên + Lớp + Ca trên thanh xanh → bấm 'Bật máy (LAN)' → bấm 'Điểm danh' (tự động LAN hoặc Gửi phiếu HS) → bấm 'Tạo thư mục HS'.\n2. Giảng bài: Bấm 'Trình chiếu' (hoặc 'Khóa chuột phím') để cả lớp tập trung.\n3. Thực hành: Bấm 'Mở nhanh' (Word/Scratch...) + 'Chặn Web & App' (ngăn game) + 'Giờ & Ghim link' (đặt đồng hồ 20 phút). Thấy em nào làm đẹp bấm 'Chiếu máy HS' + 'Tặng sao HS'.\n4. Cuối giờ: Bấm 'Thu ← Bài tập HS làm' → bấm 'Dọn ứng dụng' (hoặc 'Tắt máy' nếu là tiết cuối).",
        tip: "Lưu Sổ phòng máy ngay sau khi Điểm danh để cuối tháng xuất 1 tệp Excel báo cáo lãnh đạo nhà trường cực kỳ chuyên nghiệp.",
      },
      {
        heading: "Xử lý nhanh các sự cố thường gặp",
        badges: ["Mạng LAN", "Firewall", "Bản quyền"],
        detail:
          "• Máy học sinh không tự tìm thấy IP Giáo viên: Đảm bảo 2 máy cùng mạng LAN, sau đó trên Máy Giáo Viên vào tab 'Hệ thống & Cài đặt' → bấm 'Mở Firewall'. Nếu vẫn chặn do Router tách VLAN, nhập trực tiếp IP Máy Giáo Viên (hiện ở góc dưới phải) vào máy học sinh.\n• Không kích hoạt được mã LHTKEY: Kiểm tra đã sao chép đủ cả chuỗi bắt đầu bằng LHTKEY. và đúng với Mã máy hiển thị trên Máy Giáo Viên.\n• Cần hỗ trợ trực tiếp: Liên hệ tác giả Phạm Văn Thành qua Zalo 0962999920.",
      },
    ],
  },
];

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  const [activeId, setActiveId] = useState<string>("overview");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GUIDE_SECTIONS;
    return GUIDE_SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.steps.some(
          (st) =>
            st.heading.toLowerCase().includes(q) ||
            st.detail.toLowerCase().includes(q) ||
            (st.tip && st.tip.toLowerCase().includes(q)) ||
            (st.badges && st.badges.some((b) => b.toLowerCase().includes(q)))
        )
    );
  }, [query]);

  const current = filtered.find((s) => s.id === activeId) ?? filtered[0] ?? GUIDE_SECTIONS[0];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[86vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-base">
                Trung tâm Trợ giúp &amp; Hướng dẫn sử dụng — Lớp Học Tin v3.0
              </h2>
              <p className="text-xs text-blue-100">
                Sắp xếp theo đúng 3 tab giao diện mới • Kèm mẹo vận hành thông minh cho giáo viên
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/15 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left TOC */}
          <aside className="w-72 border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-col">
            <div className="p-3 border-b border-slate-200 dark:border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm chức năng, mẹo dùng..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filtered.map((sec) => {
                const Icon = sec.icon;
                const active = sec.id === current.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveId(sec.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-all ${
                      active
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{sec.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Author support box */}
            <div className="p-3.5 m-2 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800/60 text-[11px] space-y-1">
              <div className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Hỗ trợ kỹ thuật &amp; Bản quyền
              </div>
              <div className="text-slate-700 dark:text-slate-300 font-semibold">
                Tác giả: Phạm Văn Thành (thanhpv)
              </div>
              <div className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
                <Phone className="w-3 h-3 text-blue-600" /> SĐT / Zalo: <strong>0962999920</strong>
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Đơn vị CT: Cty CP Mía Đường Lam Sơn
              </div>
            </div>
          </aside>

          {/* Right Detail Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="pb-4 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className={`text-lg font-extrabold ${current.accent} dark:text-cyan-400`}>
                {current.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">{current.summary}</p>

              {/* Visual Flow Diagram Pill Strip */}
              {current.diagram && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {current.diagram.map((node, i) =>
                    node === "→" || node === "|" || node.startsWith("⇄") ? (
                      <span key={i} className="text-[11px] font-bold text-blue-600 dark:text-cyan-400 px-1">
                        {node}
                      </span>
                    ) : (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                      >
                        {node}
                      </span>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="space-y-4">
              {current.steps.map((st, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center font-bold flex-shrink-0">
                        {idx + 1}
                      </span>
                      {st.heading}
                    </div>
                    {st.badges && (
                      <div className="flex flex-wrap gap-1">
                        {st.badges.map((b, bi) => (
                          <span
                            key={bi}
                            className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-cyan-300 text-[10px] font-bold"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line pl-8">
                    {st.detail}
                  </p>

                  {st.tip && (
                    <div className="ml-8 p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 flex items-start gap-2 text-[11.5px] text-amber-900 dark:text-amber-200">
                      <Lightbulb className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <strong>Mẹo dùng thông minh:</strong> {st.tip}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
