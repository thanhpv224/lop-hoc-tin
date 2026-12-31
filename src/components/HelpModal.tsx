// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Built-in Help & User Guide Center (HDSD)

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Cast,
  FolderUp,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Monitor,
  Search,
  Settings,
  Shield,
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
          "Chạy tệp cài đặt Lớp Học Tin trên cả máy Giáo viên và máy Học sinh. Không cần cài thêm Python, Node.js hay thư viện phụ.",
      },
      {
        heading: "Thiết lập Máy Giáo viên (làm 1 lần)",
        detail:
          "Mở phần mềm bằng quyền Administrator ở lần đầu, vào mục Cài đặt → bấm nút 'Mở cổng Firewall LAN (TCP 5600 / UDP 5601)' để cho phép máy học sinh tự động dò tìm IP giáo viên.",
      },
      {
        heading: "Thiết lập Máy Học sinh",
        detail:
          "Bấm nút 'Chế độ Máy Học Sinh', đặt tên máy (VD: MAY-01), để trống ô IP Giáo viên để tự động dò tìm trong mạng LAN, sau đó bấm 'Kết nối lớp học'. Phần mềm sẽ tự ghi nhớ vai trò Học sinh cho các lần mở sau.",
      },
      {
        heading: "Bảo vệ mật khẩu chuyển đổi vai trò",
        detail:
          "Để tránh học sinh tự thoát về giao diện Giáo viên hoặc tự ngắt kết nối, mọi thao tác bấm 'Về Giáo viên' / 'Ngắt kết nối' đều yêu cầu Mật khẩu quản trị (mặc định: LopHocTin@2026 — đổi trong Cài đặt).",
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
        heading: "Giám sát lưới màn hình",
        detail:
          "Xem màn hình thu nhỏ tất cả máy học sinh theo thời gian thực. Kéo thanh trượt 'Cỡ ảnh' ở góc dưới trái để phóng to/thu nhỏ các thẻ máy. Nhấp đúp vào 1 máy để phóng to toàn màn hình.",
      },
      {
        heading: "Trình chiếu màn hình Giáo viên",
        detail:
          "Chọn các máy muốn trình chiếu (hoặc để mặc định toàn lớp) → bấm 'Trình chiếu'. Lõi Rust nén 1 lần và phát song song giúp hình mượt, không làm giật máy giáo viên.",
      },
      {
        heading: "Chiếu máy HS & Điều khiển máy",
        detail:
          "Chọn 1 máy học sinh tiêu biểu để trình chiếu bài làm cho cả lớp quan sát hoặc mở cửa sổ xem/hỗ trợ từ xa.",
      },
    ],
  },
  {
    id: "control",
    title: "3. Nhóm Điều khiển thiết bị",
    icon: Shield,
    summary: "Giữ trật tự lớp học chỉ với 1 cú bấm chuột.",
    steps: [
      {
        heading: "Khóa máy & Khóa chuột phím",
        detail:
          "Bấm 'Khóa máy' để phủ màn hình chờ và khóa thao tác chuột/bàn phím trên các máy đã chọn khi giáo viên giảng bài. Bấm 'Mở khóa' để học sinh tiếp tục thực hành.",
      },
      {
        heading: "Chặn / Mở Internet",
        detail:
          "Ngắt kết nối Internet ra ngoài nhưng vẫn GIỮ NGUYÊN kết nối mạng LAN phòng máy (giáo viên vẫn giám sát, thu bài bình thường). Bấm lại 'Mở mạng' khi cần tra cứu.",
      },
      {
        heading: "Mở nhanh Web / Ứng dụng",
        detail:
          "Bấm 'Mở nhanh', nhập đường link bài học (VD: https://scratch.mit.edu) hoặc tên phần mềm (VD: notepad, mspaint) để mở đồng loạt trên tất cả máy học sinh.",
      },
      {
        heading: "Tắt loa & Dọn ứng dụng",
        detail:
          "Tắt âm thanh hàng loạt hoặc đóng nhanh các cửa sổ giải trí ngoài giờ học.",
      },
    ],
  },
  {
    id: "class",
    title: "4. Nhóm Lớp học & Sơ đồ phòng máy",
    icon: Users,
    summary: "Quản lý danh sách nhiều lớp và bố trí sơ đồ chỗ ngồi trực quan.",
    steps: [
      {
        heading: "Quản lý lớp học",
        detail:
          "Thêm mới nhiều lớp (VD: 6A1, 6A2, 10A1...), dán danh sách họ tên học sinh và chọn 'Lớp đang học' ngay trên thanh trạng thái phía trên.",
      },
      {
        heading: "Sơ đồ phòng máy",
        detail:
          "Gán tên học sinh vào từng máy (MAY-01, MAY-02...) giúp dễ dàng nhận biết ai đang ngồi máy nào, ai đang giơ tay phát biểu.",
      },
    ],
  },
  {
    id: "learning",
    title: "5. Nhóm Học tập & Gọi ngẫu nhiên",
    icon: GraduationCap,
    summary: "Tăng tương tác lớp học với gọi tên ngẫu nhiên, kiểm tra và học liệu.",
    steps: [
      {
        heading: "Gọi ngẫu nhiên",
        detail:
          "Bấm 'Gọi ngẫu nhiên' để mở vòng quay chọn ngẫu nhiên 1 học sinh đang trực tuyến hoặc trong danh sách lớp trả lời câu hỏi, tạo không khí hào hứng.",
      },
      {
        heading: "Giơ tay phát biểu (2 chiều)",
        detail:
          "Học sinh bấm nút '✋ Giơ tay' trên máy mình; máy Giáo viên lập tức hiện thẻ cảnh báo nhấp nháy nổi bật kèm tên máy đang giơ tay.",
      },
      {
        heading: "Soạn giáo án, Đề kiểm tra CV 7991 & Trò chơi học tập",
        detail:
          "Các phân hệ mở rộng của hệ sinh thái Lớp Học Tin đang tiếp tục được hoàn thiện và tự động cập nhật miễn phí qua hệ thống Auto-Update.",
      },
    ],
  },
  {
    id: "files",
    title: "6. Nhóm Tệp & Liên lạc",
    icon: FolderUp,
    summary: "Phát tài liệu 1 chạm, thu bài tự động nén ZIP và nhắn tin tức thời.",
    steps: [
      {
        heading: "Truyền tệp (Phát bài)",
        detail:
          "Bấm 'Truyền tệp' và chọn tệp bài tập (.docx, .sb3, .py, hình ảnh...). Tệp được mã hóa AES-256-GCM và tự lưu vào thư mục Desktop\\TaiLieu_LopHocTin trên máy học sinh.",
      },
      {
        heading: "Thu bài tự động (ZIP)",
        detail:
          "Học sinh lưu bài trong thư mục quy định trên Desktop (mặc định: BaiTap). Giáo viên bấm 'Thu bài' → từng máy tự nén ZIP gửi về thư mục Desktop\\LopHocTin_ThuBai phân theo tên từng máy.",
      },
      {
        heading: "Gửi tin nhắn",
        detail:
          "Gửi thông báo, yêu cầu bài tập hoặc nhắc nhở hiện nổi trực tiếp trên màn hình các máy đã chọn.",
      },
    ],
  },
  {
    id: "license",
    title: "7. Bản quyền, Cập nhật & Xử lý sự cố",
    icon: KeyRound,
    summary: "Chính sách dùng thử 7 ngày, kích hoạt miễn phí phi thương mại và cập nhật phần mềm.",
    steps: [
      {
        heading: "Dùng thử 7 ngày & Kích hoạt miễn phí",
        detail:
          "Mỗi máy cài mới được dùng thử đầy đủ 7 ngày. Để mở khóa vĩnh viễn (miễn phí cho giáo viên, chống thương mại hóa), bấm mục 'Bản quyền' → Sao chép Mã máy (LHT-XXXX-XXXX-XXXX) → gửi Zalo 0962999920 (Phạm Văn Thành) để nhận mã kích hoạt.",
      },
      {
        heading: "Cập nhật 2 tầng (GitHub & Đẩy qua LAN)",
        detail:
          "Máy Giáo viên vào Cài đặt → 'Kiểm tra bản mới (GitHub)' để tự cập nhật. Sau đó dùng nút 'Đẩy cập nhật cho máy HS qua LAN' để nâng cấp đồng loạt toàn phòng máy mà không cần đi cắm USB từng máy.",
      },
      {
        heading: "Sự cố: Máy học sinh không tự tìm thấy IP Giáo viên?",
        detail:
          "Hãy chắc chắn 2 máy cùng 1 dải mạng LAN/Wi-Fi, và trên máy Giáo viên đã bấm 'Mở cổng Firewall LAN' (chạy quyền Administrator) trong mục Cài đặt.",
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
        className="w-full max-w-5xl h-[82vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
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
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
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
