// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Built-in Help & User Guide Center (HDSD)

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  FileSpreadsheet,
  FolderUp,
  Gamepad2,
  HelpCircle,
  KeyRound,
  Monitor,
  Search,
  Settings,
  Shield,
  Sparkles,
  Users,
  X,
} from "lucide-react";

interface HelpModalProps {
  onClose: () => void;
}

interface GuideSection {
  id: string;
  title: string;
  icon: React.FC<{ className?: string }>;
  summary: string;
  steps: Array<{ heading: string; detail: string }>;
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "setup",
    title: "1. Cài đặt & Kết nối phòng máy",
    icon: Settings,
    summary: "Thiết lập nhanh máy Giáo viên và các máy Học sinh trong cùng mạng LAN.",
    steps: [
      {
        heading: "Cài đặt chung 1 bộ cài (.msi / .exe)",
        detail:
          "Chạy tệp cài đặt Lớp Học Tin trên cả máy Giáo viên và máy Học sinh. Không cần cài thêm Python, Node.js hay Microsoft Office.",
      },
      {
        heading: "Thiết lập Máy Giáo viên (chỉ làm 1 lần đầu)",
        detail:
          "Mở phần mềm bằng quyền Administrator ở lần đầu, vào Cài đặt → bấm 'Mở cổng Firewall LAN (TCP 5600 / UDP 5601)' để mở luồng dò tìm IP tự động 2 chiều đa card mạng.",
      },
      {
        heading: "Thiết lập vai trò ngay lần mở đầu tiên",
        detail:
          "Khi cài mới mở phần mềm lần đầu, hệ thống hiển thị 2 lựa chọn: Máy Giáo Viên hoặc Máy Học Sinh. Nếu chọn Máy Giáo Viên sẽ mở toàn bộ tính năng và đặt Mật khẩu phòng máy + Mật khẩu chuyển đổi. Nếu chọn Máy Học Sinh sẽ chỉ hiển thị giao diện kết nối gọn nhẹ và tự ẩn vào khay hệ thống (System Tray).",
      },
      {
        heading: "Khay hệ thống, Tự khởi động & Chống tắt trên Máy Học Sinh",
        detail:
          "Trên Máy Học Sinh, ứng dụng tự động đăng ký khởi động cùng Windows (Task Scheduler) kèm cơ chế tự bật lại sau 1 phút nếu bị tắt qua Task Manager, ẩn gọn vào khay hệ thống (System Tray) và tự bật lên khi Giáo viên phát bài/trình chiếu. Khi máy học sinh bị ngắt kết nối đột ngột, Máy Giáo Viên sẽ phát âm báo + cảnh báo đỏ ngay lập tức. Khi bấm 'Về GV' hoặc 'Ngắt kết nối', mật khẩu được đối chiếu trực tiếp với Máy Giáo Viên.",
      },
    ],
  },
  {
    id: "monitor",
    title: "2. Nhóm Giám sát & Trình chiếu",
    icon: Monitor,
    summary: "Theo dõi toàn bộ màn hình phòng máy, trình chiếu bài giảng mượt mà.",
    steps: [
      {
        heading: "Giám sát lưới màn hình & Xem phóng to HD 1440p sắc nét",
        detail:
          "Lưới giám sát hiển thị ảnh rõ nét (480p). Khi nhấp đúp phóng to hoặc bấm 'Xem HD máy HS', máy học sinh tự động chuyển sang luồng HD 1440p (chất lượng cao) để giáo viên nhìn rõ từng thao tác và chữ học sinh đang gõ.",
      },
      {
        heading: "Trình chiếu màn hình Giáo viên & Dừng an toàn",
        detail:
          "Chọn các máy muốn trình chiếu (hoặc để mặc định toàn lớp) → bấm 'Trình chiếu'. Khi bấm 'Dừng trình chiếu', toàn bộ máy học sinh sẽ tự thoát màn hình trình chiếu ngay lập tức (kèm cơ chế tự thoát an toàn sau 4 giây nếu mất tín hiệu mạng).",
      },
      {
        heading: "Điều khiển chuột & bàn phím máy học sinh từ xa",
        detail:
          "Chọn 1 máy học sinh → bấm 'Điều khiển máy' (hoặc bấm 'Bật điều khiển chuột & phím' trong cửa sổ Xem HD). Di chuột, nhấp trái/phải, cuộn chuột và gõ phím (kể cả tiếng Việt) trực tiếp trên màn hình học sinh với độ trễ thấp (~8 FPS). Có sẵn nút gửi tổ hợp Ctrl+C, Ctrl+V, Alt+Tab, Win. Bấm Shift+Esc hoặc nút 'Tắt điều khiển' để thoát.",
      },
    ],
  },
  {
    id: "control",
    title: "3. Nhóm Điều khiển thiết bị",
    icon: Shield,
    summary: "Giữ trật tự phòng máy chỉ với 1 cú bấm chuột.",
    steps: [
      {
        heading: "Khóa máy (che màn hình) & Khóa chuột phím (giữ nguyên màn hình)",
        detail:
          "• Khóa máy: Phủ màn hình chờ toàn màn hình và khóa thao tác.\n• Khóa chuột phím / Mở chuột phím: Giữ nguyên màn hình bài học đang mở nhưng đóng băng chuột & bàn phím trên từng máy được đánh dấu (hoặc toàn bộ lớp nếu chưa chọn máy nào) để học sinh tập trung nghe giảng. Khi mở khóa, chuột phím hoạt động bình thường trở lại ngay lập tức và không tốn tài nguyên nền.",
      },
      {
        heading: "Chặn / Mở Internet (giữ nguyên LAN)",
        detail:
          "Ngắt kết nối Internet ra ngoài nhưng vẫn giữ nguyên mạng LAN nội bộ để giáo viên tiếp tục giám sát, phát bài và thu bài bình thường.",
      },
      {
        heading: "Chặn Web & App (Danh sách Trang web & Phần mềm/Game bị chặn / được dùng)",
        detail:
          "Bấm 'Chặn Web & App' trong tab Giám sát & Điều khiển để quản lý 2 nhóm danh sách (có sẵn mẫu Facebook, TikTok, YouTube, Poki, CrazyGames, GameVui, Y8, Roblox, Minecraft, Liên Minh, Valorant, BlueStacks, Zalo, Discord... và danh sách được phép dùng như OLM, VioEdu, Scratch, Code.org, Word, Excel, VS Code...). Có thể bật/tắt, thêm hoặc xóa tự do rồi bấm 'Áp dụng chặn' hoặc 'Gỡ tất cả chặn'.",
      },
      {
        heading: "Mở nhanh Web / Ứng dụng, Tắt loa & Bật máy qua mạng LAN (Wake-on-LAN)",
        detail:
          "• Mở nhanh: Mở đồng loạt link bài học hoặc phần mềm trên máy học sinh.\n• Bật máy (LAN): Phần mềm tự động ghi nhớ địa chỉ MAC của các máy học sinh mỗi khi kết nối. Đầu giờ học, giáo viên bấm 'Bật máy (LAN)' → 'Bật tất cả máy đang tắt' (hoặc chọn từng máy) để đánh thức cả phòng máy qua dây mạng LAN (máy học sinh cần bật Wake on LAN trong BIOS/card mạng).",
      },
    ],
  },
  {
    id: "class",
    title: "4. Quản lý Lớp học, Chia ca, Nhiều Giáo viên & Sơ đồ phòng",
    icon: Users,
    summary: "Quản lý nhiều giáo viên dùng chung phòng máy, nhập danh sách Excel, chia ca/nhóm, điểm danh tự động & xuất sổ phòng máy.",
    steps: [
      {
        heading: "Quản lý nhiều giáo viên dùng chung 1 phòng máy",
        detail:
          "Vào 'Hệ thống & Cài đặt' → 'Lớp học & Ca' → thẻ 'Giáo viên dùng chung phòng' để thêm tất cả các thầy/cô cùng sử dụng phòng máy. Chọn nhanh Giáo viên đang trực ngay trên thanh trạng thái màu xanh — phần mềm sẽ tự ghi đúng tên Giáo viên vào Sổ nhật ký phòng máy.",
      },
      {
        heading: "Nhập danh sách học sinh từ Excel/CSV & Phân công máy ngồi",
        detail:
          "Chọn lớp → bấm 'Dán từ Excel' (copy cột họ tên từ Excel/SMAS/VnEdu rồi dán vào) hoặc 'Nhập CSV'. Bấm 'Xếp 1 HS/máy' hoặc 'Xếp 2 HS/máy' để tự động đánh số máy ngồi. Khi chọn Lớp & Ca đang dạy trên thanh màu xanh, tên học sinh trên lưới giám sát, Sơ đồ phòng máy và Gọi ngẫu nhiên tự động đổi theo đúng chỗ ngồi của lớp đó.",
      },
      {
        heading: "Chia ca / Nhóm thực hành (Ca 1, Ca 2 / Nhóm 1, 2, 3)",
        detail:
          "Khi sĩ số lớp đông hơn số máy, bấm 'Chia tự động' để tách lớp thành 2 hoặc 3 Ca/Nhóm và tự đánh số máy từ MAY-01 độc lập cho từng ca. Khi thu bài tập, phần mềm tự tạo thư mục riêng theo lớp và ca (Desktop\\Bài tập HS làm\\Lop_6A1 - Ca 1\\...).",
      },
      {
        heading: "Điểm danh tự động theo mạng LAN & Sổ sử dụng phòng máy",
        detail:
          "Mở thẻ 'Điểm danh & Sổ phòng máy' (hoặc bấm nút 'Sổ lớp' trên thanh xanh) → bấm 'Điểm danh tự động theo LAN' để tự đánh dấu Có mặt / Vắng dựa trên máy đang bật → bấm 'Lưu vào Sổ phòng máy' và xuất Excel (.csv chuẩn tiếng Việt) bất cứ lúc nào.",
      },
      {
        heading: "Sơ đồ phòng máy (Kiểu Lưới Hàng×Cột hoặc Vòng cung chữ U)",
        detail:
          "Vào Hệ thống & Cài đặt → Sơ đồ phòng để chọn bố cục thực tế của phòng Tin học: Kiểu Lưới (nhập Số hàng × Số cột) hoặc Kiểu Vòng cung chữ U (nhập số lượng máy theo từng cạnh: Cạnh trái, Cạnh đáy giữa, Cạnh phải). Cấu hình tự động lưu và bấm trực tiếp vào từng máy để xem màn hình HD.",
      },
    ],
  },
  {
    id: "lesson_ai",
    title: "5. Soạn giáo án AI (CV 5512)",
    icon: Sparkles,
    summary: "Tích hợp Gemini AI soạn giáo án chuẩn Bộ GD&ĐT và xuất thẳng Word / PowerPoint.",
    steps: [
      {
        heading: "Bước 1: Nhập Gemini API Key (miễn phí)",
        detail:
          "Truy cập aistudio.google.com để lấy 1 khóa API miễn phí, dán vào ô 'Gemini API Key' trong cửa sổ Soạn giáo án. Khóa sẽ tự động lưu an toàn trong %APPDATA% cho các lần dùng sau.",
      },
      {
        heading: "Bước 2: Nhập thông tin bài dạy & Soạn tự động",
        detail:
          "Chọn mô hình AI (khuyên dùng gemini-2.5-flash nhanh, ổn định), nhập Cấp/Lớp, Bộ sách (Kết nối tri thức / Chân trời sáng tạo / Cánh diều), Tên bài học, Thời lượng và Yêu cầu bổ sung → bấm 'Soạn giáo án bằng AI'.",
      },
      {
        heading: "Bước 3: Chỉnh sửa & Xuất Word (.docx) / PowerPoint (.pptx)",
        detail:
          "Xem và chỉnh sửa trực tiếp nội dung ở khung bên phải. Bấm 'Xuất Word (.docx)' để lưu giáo án chuẩn CV 5512, hoặc 'Xuất PowerPoint (.pptx)' để tạo sẵn bộ slide 16:9 tại Desktop\\LopHocTin_GiaoAn\\ (không cần cài MS Office).",
      },
    ],
  },
  {
    id: "exam_cv7991",
    title: "6. Kiểm tra CV 7991 & Ngân hàng câu hỏi",
    icon: FileSpreadsheet,
    summary: "Quản lý ngân hàng câu hỏi, xuất đề chuẩn Công văn 7991 và tổ chức thi LAN chấm tự động.",
    steps: [
      {
        heading: "Ngân hàng câu hỏi (thêm thủ công hoặc tạo bằng AI)",
        detail:
          "Mở tab 'Ngân hàng câu hỏi' để xem các câu hỏi có sẵn (Tiểu học, THCS, THPT). Bạn có thể thêm câu hỏi mới theo mức độ (Nhận biết / Thông hiểu / Vận dụng) hoặc bấm 'Tạo 3 câu bằng Gemini AI' để AI tự sinh câu hỏi theo chủ đề.",
      },
      {
        heading: "Tạo đề kiểm tra chuẩn Công văn 7991 (Xuất Word)",
        detail:
          "Mở tab 'Tạo đề chuẩn CV 7991', nhập tên trường, tiêu đề, thời gian và số lượng câu cho 3 phần (Phần I: TNKQ 4 lựa chọn, Phần II: Đúng/Sai, Phần III: Tự luận) → bấm 'Xuất Đề + Ma trận đặc tả + Đáp án CV 7991 (.docx)'. Tệp lưu tại Desktop\\LopHocTin_DeThi\\.",
      },
      {
        heading: "Tổ chức thi trắc nghiệm LAN trực tiếp",
        detail:
          "Mở tab 'Thi trắc nghiệm LAN trực tiếp', chọn số câu và thời gian (phút) → bấm 'Phát đề thi xuống máy học sinh'. Màn hình học sinh sẽ tự mở giao diện làm bài có đồng hồ đếm ngược; khi nộp bài, điểm thang 10 tự động chấm và đổ về bảng tổng hợp trên máy Giáo viên.",
      },
    ],
  },
  {
    id: "games",
    title: "7. Kho 6 Trò chơi học tập & Gọi ngẫu nhiên",
    icon: Gamepad2,
    summary: "6 trò chơi Tin học 60 FPS thi đua qua mạng LAN kèm bảng xếp hạng trực tiếp.",
    steps: [
      {
        heading: "Danh sách 6 trò chơi tích hợp",
        detail:
          "1) Đố vui tính điểm (đúng & nhanh nhận điểm cao); 2) Rung chuông vàng (sai là dừng cuộc chơi); 3) Ai là triệu phú (có quyền trợ giúp 50:50); 4) Lật thẻ ghép đôi (ghép cặp khái niệm Tin học); 5) Mật mã nhị phân (bật/tắt 8 bóng đèn bit 128→1); 6) Luyện gõ phím tốc độ (đo WPM & độ chính xác).",
      },
      {
        heading: "Phát trò chơi cho cả lớp hoặc Chơi thử",
        detail:
          "Bấm 'Trò chơi học tập' trên Ribbon → chọn trò chơi → bấm 'Phát cho lớp' để toàn bộ máy học sinh mở game cùng lúc và theo dõi Bảng xếp hạng trực tiếp. Bấm 'Chơi thử' để giáo viên trải nghiệm trước hoặc chiếu lên màn hình chung.",
      },
      {
        heading: "Gọi ngẫu nhiên & Giơ tay phát biểu",
        detail:
          "Bấm 'Gọi ngẫu nhiên' để quay chọn ngẫu nhiên 1 học sinh đang trực tuyến. Khi học sinh bấm '✋ Giơ tay', máy Giáo viên lập tức hiện thẻ cảnh báo nhấp nháy nổi bật.",
      },
    ],
  },
  {
    id: "files",
    title: "8. Tài liệu - Bài Tập & Liên lạc",
    icon: FolderUp,
    summary: "Tạo nhanh thư mục Desktop, gửi tài liệu vào Tài liệu học và tự động thu bài về Desktop\\Bài tập HS làm.",
    steps: [
      {
        heading: "Tạo thư mục HS (Tài liệu học & Bài tập HS làm)",
        detail:
          "Mở tab 'Tài liệu - Bài Tập' → bấm 'Tạo thư mục HS'. Phần mềm sẽ đồng loạt tạo sẵn 2 thư mục 'Tài liệu học' và 'Bài tập HS làm' trên Desktop của tất cả các máy học sinh đang chọn.",
      },
      {
        heading: "Gửi tài liệu → Desktop\\Tài liệu học",
        detail:
          "Bấm 'Gửi → Tài liệu học' và chọn tệp (.docx, .sb3, .py, hình ảnh...). Tệp được mã hóa AES-256-GCM và tự lưu vào thư mục Desktop\\Tài liệu học trên máy học sinh.",
      },
      {
        heading: "Thu bài tự động ← Desktop\\Bài tập HS làm",
        detail:
          "Học sinh lưu bài trong thư mục Desktop\\Bài tập HS làm. Giáo viên bấm 'Thu ← Bài tập HS làm' → các máy học sinh tự nén ZIP gửi về, hệ thống tự động tạo thư mục Desktop\\Bài tập HS làm trên máy giáo viên (nếu chưa có) và giải nén gọn theo từng tên máy/học sinh. Bấm 'Mở thư mục thu bài' để xem ngay.",
      },
      {
        heading: "Gửi tin nhắn, Hỏi đáp 2 chiều, Đồng hồ thực hành, Ghim link & Tặng sao",
        detail:
          "• Bàn học số trên Máy Học Sinh tự động mở toàn màn hình, giữ màn hình luôn sáng (chống tắt màn hình & chống ngủ đông) và có nút mở nhanh 'Tài liệu học', 'Bài tập HS làm' và 'Nộp bài ngay cho GV'.\n• Học sinh có thể nhắn hỏi riêng Giáo viên hoặc bấm 'Báo lỗi máy tính' (chuột, phím, mạng...) — mọi tin nhắn và báo lỗi hiện ngay trong 'Hộp thư HS' của tab Học tập & Tài liệu.\n• Giáo viên có thể bấm 'Giờ & Ghim link' để chạy đồng hồ đếm ngược bài thực hành + ghim liên kết học tập lên màn hình học sinh, hoặc bấm 'Tặng sao HS' để khen thưởng học sinh làm bài tốt.",
      },
    ],
  },
  {
    id: "license",
    title: "9. Bản quyền, Cập nhật & Xử lý sự cố",
    icon: KeyRound,
    summary: "Chính sách dùng thử 7 ngày, kích hoạt miễn phí phi thương mại và cập nhật phần mềm.",
    steps: [
      {
        heading: "Dùng thử 7 ngày, Kích hoạt miễn phí & Tự kích hoạt máy học sinh theo Máy Giáo Viên",
        detail:
          "• Mỗi máy cài mới được dùng thử đầy đủ 7 ngày. Để mở khóa vĩnh viễn miễn phí cho mục đích giáo dục, vào tab 'Hệ thống & Cài đặt' → 'Bản quyền' → Sao chép Mã máy (LHT-XXXX-XXXX-XXXX) → gửi Zalo 0962999920 (Phạm Văn Thành) để nhận mã mở khóa LHTKEY.\n• Kích hoạt máy học sinh theo Máy Giáo Viên: Chỉ cần kích hoạt bản quyền cho duy nhất Máy Giáo Viên! Toàn bộ máy học sinh khi kết nối vào phòng máy sẽ TỰ ĐỘNG được kích hoạt bản quyền (có xác thực chữ ký số Ed25519 an toàn, chỉ áp dụng cho chế độ Máy Học Sinh). Giáo viên cũng có thể bấm nút 'Kích hoạt máy HS' trong tab 'Hệ thống & Cài đặt' để đồng bộ ngay lập tức.",
      },
      {
        heading: "Cập nhật thông minh (Online GitHub, Cập nhật tất cả máy HS từ máy chủ & Đẩy qua LAN)",
        detail:
          "Vào Cài đặt → Cập nhật & Tác giả:\n• Kiểm tra bản mới (GitHub): Tự cập nhật Máy Giáo Viên.\n• Cập nhật tất cả máy học sinh từ máy chủ: Ra lệnh cho toàn bộ máy học sinh đang trực tuyến tự kiểm tra, tải bản mới có chữ ký số từ GitHub và tự cài đặt lại (có bảng theo dõi tiến trình từng máy).\n• Đẩy tệp cập nhật qua LAN: Dành cho phòng máy học sinh bị chặn Internet, chọn file .msi/.exe để gửi qua LAN.",
      },
      {
        heading: "Xử lý sự cố thường gặp",
        detail:
          "• Không tự tìm thấy IP Giáo viên: Đảm bảo 2 máy cùng mạng LAN và máy Giáo viên đã bấm 'Mở cổng Firewall LAN' (chạy Administrator).\n• Không kích hoạt được mã LHTKEY: Kiểm tra đã sao chép đầy đủ toàn bộ chuỗi bắt đầu bằng LHTKEY. và đúng với Mã máy hiện tại.",
      },
    ],
  },
];

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  const [activeId, setActiveId] = useState<string>("setup");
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
            st.heading.toLowerCase().includes(q) || st.detail.toLowerCase().includes(q)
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
        className="w-full max-w-5xl h-[84vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-cyan-600 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                Trung tâm Trợ giúp & Hướng dẫn sử dụng — Lớp Học Tin
              </h2>
              <p className="text-xs text-blue-100">
                Tác giả: Phạm Văn Thành (thanhpv) • Zalo: 0962999920 • Cty CP Mía Đường Lam Sơn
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
        <div className="flex-1 flex min-h-0">
          {/* Left Navigation */}
          <div className="w-72 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3 bg-slate-50/70 dark:bg-slate-950/40">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm nhanh hướng dẫn..."
                className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1">
              {filtered.map((sec) => {
                const Icon = sec.icon;
                const active = current.id === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveId(sec.id)}
                    className={`w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{sec.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800/50 text-[11px] space-y-1">
              <div className="font-bold text-blue-800 dark:text-blue-200 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" /> Hỗ trợ kỹ thuật miễn phí
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                Tác giả: <strong>Phạm Văn Thành</strong>
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                Zalo / SĐT: <strong>0962999920</strong>
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Cty CP Mía Đường Lam Sơn
              </div>
            </div>
          </div>

          {/* Right Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {current.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {current.summary}
              </p>
            </div>

            <div className="space-y-3">
              {current.steps.map((st, i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1.5"
                >
                  <div className="text-sm font-bold text-blue-700 dark:text-blue-400">
                    {st.heading}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {st.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
