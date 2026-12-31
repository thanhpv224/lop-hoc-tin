// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Question Bank (CV 7991 & Classroom Quiz/Games)

export type CognitiveLevel = "biet" | "hieu" | "vandung";
export type QuestionKind = "mcq" | "tf" | "essay";

export interface BankQuestion {
  id: string;
  grade: string;
  topic: string;
  kind: QuestionKind;
  level: CognitiveLevel;
  prompt: string;
  /** 4 options for mcq, or 4 statements for tf */
  options: string[];
  /** Index 0..3 for mcq */
  answerIndex?: number;
  /** 4 booleans for tf */
  tfAnswers?: boolean[];
  /** Suggested solution for essay */
  essayGuide?: string;
}

const STORAGE_KEY = "lop_hoc_tin_question_bank_v1";

export const DEFAULT_QUESTIONS: BankQuestion[] = [
  {
    id: "q1",
    grade: "THCS",
    topic: "Thông tin & Dữ liệu",
    kind: "mcq",
    level: "biet",
    prompt: "Đơn vị cơ bản nhỏ nhất dùng để biểu diễn thông tin trong máy tính là gì?",
    options: ["Byte", "Bit", "Kilobyte", "Megabyte"],
    answerIndex: 1,
  },
  {
    id: "q2",
    grade: "THCS",
    topic: "Hệ nhị phân",
    kind: "mcq",
    level: "hieu",
    prompt: "Số thập phân 13 được biểu diễn trong hệ nhị phân là bao nhiêu?",
    options: ["1011", "1100", "1101", "1110"],
    answerIndex: 2,
  },
  {
    id: "q3",
    grade: "THCS",
    topic: "Mạng máy tính",
    kind: "mcq",
    level: "biet",
    prompt: "Mạng cục bộ kết nối các máy tính trong phạm vi một phòng máy hoặc tòa nhà được viết tắt là gì?",
    options: ["WAN", "LAN", "MAN", "VPN"],
    answerIndex: 1,
  },
  {
    id: "q4",
    grade: "Tiểu học",
    topic: "Phần cứng máy tính",
    kind: "mcq",
    level: "biet",
    prompt: "Thiết bị nào sau đây dùng để nhập dữ liệu văn bản vào máy tính?",
    options: ["Màn hình", "Loa", "Bàn phím", "Máy in"],
    answerIndex: 2,
  },
  {
    id: "q5",
    grade: "THCS",
    topic: "An toàn thông tin",
    kind: "mcq",
    level: "hieu",
    prompt: "Mật khẩu nào sau đây được đánh giá là mạnh và an toàn nhất?",
    options: ["12345678", "nguyenvana", "20122012", "TinHoc@2026!#"],
    answerIndex: 3,
  },
  {
    id: "q6",
    grade: "THCS",
    topic: "Bảng tính điện tử",
    kind: "mcq",
    level: "vandung",
    prompt: "Trong Excel, công thức nào dùng để tính giá trị trung bình các ô từ A1 đến A10?",
    options: ["=SUM(A1:A10)", "=AVERAGE(A1:A10)", "=COUNT(A1:A10)", "=MAX(A1:A10)"],
    answerIndex: 1,
  },
  {
    id: "q7",
    grade: "THPT",
    topic: "Lập trình Python",
    kind: "mcq",
    level: "hieu",
    prompt: "Kết quả của phép toán 17 // 5 trong ngôn ngữ lập trình Python là bao nhiêu?",
    options: ["3.4", "3", "2", "4"],
    answerIndex: 1,
  },
  {
    id: "q8",
    grade: "THPT",
    topic: "Cơ sở dữ liệu SQL",
    kind: "mcq",
    level: "vandung",
    prompt: "Câu lệnh SQL nào dùng để lọc các bản ghi thỏa mãn điều kiện cụ thể?",
    options: ["ORDER BY", "GROUP BY", "WHERE", "INSERT INTO"],
    answerIndex: 2,
  },
  {
    id: "q9",
    grade: "THCS",
    topic: "Đạo đức số & An toàn mạng",
    kind: "tf",
    level: "hieu",
    prompt: "Xét các nhận định sau về an toàn khi sử dụng Internet:",
    options: [
      "a) Không chia sẻ mã OTP và mật khẩu tài khoản cho người lạ.",
      "b) Nên bấm vào mọi đường link trúng thưởng gửi qua tin nhắn.",
      "c) Cần kiểm chứng nguồn tin trước khi chia sẻ lên mạng xã hội.",
      "d) Có thể dùng chung 1 mật khẩu đơn giản cho tất cả tài khoản.",
    ],
    tfAnswers: [true, false, true, false],
  },
  {
    id: "q10",
    grade: "THPT",
    topic: "Thuật toán & Lập trình",
    kind: "tf",
    level: "vandung",
    prompt: "Xét các phát biểu về thuật toán tìm kiếm nhị phân (Binary Search):",
    options: [
      "a) Chỉ áp dụng đúng khi danh sách đầu vào đã được sắp xếp.",
      "b) Mỗi bước so sánh giúp thu hẹp một nửa không gian tìm kiếm.",
      "c) Độ phức tạp thời gian trường hợp xấu nhất là O(n²).",
      "d) Nhanh hơn tìm kiếm tuần tự rất nhiều khi dữ liệu lớn.",
    ],
    tfAnswers: [true, true, false, true],
  },
  {
    id: "q11",
    grade: "THCS",
    topic: "Thuật toán",
    kind: "essay",
    level: "vandung",
    prompt: "Em hãy trình bày thuật toán (bằng liệt kê các bước hoặc sơ đồ khối) để tìm số lớn nhất trong 3 số a, b, c nhập từ bàn phím.",
    options: [],
    essayGuide:
      "B1: Nhập 3 số a, b, c. B2: Gán max = a. B3: Nếu b > max thì max = b. B4: Nếu c > max thì max = c. B5: Xuất giá trị max.",
  },
  {
    id: "q12",
    grade: "THCS",
    topic: "Bảng tính điện tử",
    kind: "essay",
    level: "vandung",
    prompt: "Nêu ý nghĩa của 3 hàm SUM, AVERAGE, MAX trong phần mềm bảng tính và cho ví dụ minh họa cụ thể.",
    options: [],
    essayGuide:
      "SUM tính tổng (=SUM(B2:B10)), AVERAGE tính trung bình cộng (=AVERAGE(B2:B10)), MAX tìm giá trị lớn nhất (=MAX(B2:B10)).",
  },
];

export function loadQuestionBank(): BankQuestion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BankQuestion[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_QUESTIONS;
}

export function saveQuestionBank(items: BankQuestion[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota
  }
}
