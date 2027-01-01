// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — AI Lesson Planner (CV 5512) + Word/PowerPoint Exporter

import React, { useEffect, useState } from "react";
import {
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Loader2,
  Presentation,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import {
  aiGenerate,
  aiListModels,
  exportPowerpointPptx,
  exportWordDocx,
  openExternalUrl,
  type DocParagraph,
  type GeminiModelInfo,
  type SlideData,
} from "../lib/tauri";

const DEFAULT_GEMINI_MODELS: GeminiModelInfo[] = [
  { id: "gemini-3.8-flash", display_name: "Gemini 3.8 Flash (Mới nhất — Rất mạnh & nhanh)" },
  { id: "gemini-3.6-flash", display_name: "Gemini 3.6 Flash (Thông minh & nhanh)" },
  { id: "gemini-3.5-flash-lite", display_name: "Gemini 3.5 Flash-Lite (Siêu nhẹ)" },
  { id: "gemini-3.1-pro-preview", display_name: "Gemini 3.1 Pro (Chuyên sâu cao cấp)" },
  { id: "gemini-2.5-flash", display_name: "Gemini 2.5 Flash (Ổn định — Khuyên dùng)" },
  { id: "gemini-2.5-pro", display_name: "Gemini 2.5 Pro (Chuyên sâu ổn định)" },
  { id: "gemini-2.5-flash-lite", display_name: "Gemini 2.5 Flash-Lite (Nhẹ)" },
];

interface LessonAiModalProps {
  apiKey: string;
  model: string;
  onSaveAiConfig: (key: string, model: string) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export const LessonAiModal: React.FC<LessonAiModalProps> = ({
  apiKey: initialKey,
  model: initialModel,
  onSaveAiConfig,
  onNotify,
  onClose,
}) => {
  const [apiKey, setApiKey] = useState(initialKey);
  const [model, setModel] = useState(initialModel || "gemini-2.5-flash");
  const savedDraft = (() => {
    try {
      return JSON.parse(localStorage.getItem("lht_lesson_ai_draft_v1") || "{}") as Record<
        string,
        string
      >;
    } catch {
      return {} as Record<string, string>;
    }
  })();
  const [grade, setGrade] = useState(savedDraft.grade || "Lớp 6 (THCS)");
  const [book, setBook] = useState(savedDraft.book || "Kết nối tri thức với cuộc sống");
  const [lessonName, setLessonName] = useState(
    savedDraft.lessonName || "Bài 1: Thông tin và dữ liệu"
  );
  const [periods, setPeriods] = useState(savedDraft.periods || "2 tiết");
  const [extra, setExtra] = useState(
    savedDraft.extra ||
      "Tích hợp hoạt động thực hành trên máy tính và câu hỏi khởi động hấp dẫn."
  );

  const [busy, setBusy] = useState(false);
  const [resultText, setResultText] = useState(savedDraft.resultText || "");

  useEffect(() => {
    try {
      localStorage.setItem(
        "lht_lesson_ai_draft_v1",
        JSON.stringify({ grade, book, lessonName, periods, extra, resultText })
      );
    } catch {
      // ignore
    }
  }, [grade, book, lessonName, periods, extra, resultText]);
  const [error, setError] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [showApiGuide, setShowApiGuide] = useState(false);
  const [modelsList, setModelsList] = useState<GeminiModelInfo[]>(DEFAULT_GEMINI_MODELS);
  const [loadingModels, setLoadingModels] = useState(false);

  const handleRefreshModels = async () => {
    if (!apiKey.trim()) {
      onNotify("Hãy nhập Gemini API Key trước rồi bấm cập nhật danh sách mô hình!");
      return;
    }
    setLoadingModels(true);
    try {
      const live = await aiListModels(apiKey);
      if (live.length > 0) {
        setModelsList(live);
        if (!live.some((m) => m.id === model)) {
          setModel(live[0].id);
        }
        onNotify(`Đã tải ${live.length} mô hình Gemini mới nhất từ tài khoản của bạn!`);
      } else {
        onNotify("Không tìm thấy mô hình nào khả dụng cho khóa API này.");
      }
    } catch (err) {
      onNotify(String(err));
    } finally {
      setLoadingModels(false);
    }
  };

  const handleGenerate = async () => {
    setBusy(true);
    setError(null);
    onSaveAiConfig(apiKey, model);

    const prompt = `Bạn là giáo viên Tin học giỏi của Việt Nam. Hãy soạn Kế hoạch bài dạy (Giáo án) chi tiết chuẩn Công văn 5512 của Bộ GD&ĐT bằng tiếng Việt chuẩn mực, trình bày rõ ràng không dùng ký tự Markdown phức tạp (không dùng ** hay ###, hãy dùng tiêu đề IN HOA rõ ràng):
- Cấp/Lớp: ${grade}
- Bộ sách: ${book}
- Tên bài học: ${lessonName}
- Thời lượng: ${periods}
- Yêu cầu bổ sung: ${extra}

Cấu trúc bắt buộc:
I. MỤC TIÊU (Kiến thức, Năng lực Tin học & Năng lực chung, Phẩm chất)
II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU
III. TIẾN TRÌNH DẠY HỌC
  1. Hoạt động 1: Khởi động (Mục tiêu, Nội dung, Sản phẩm, Tổ chức thực hiện)
  2. Hoạt động 2: Hình thành kiến thức mới (chi tiết các nhiệm vụ)
  3. Hoạt động 3: Luyện tập (kèm câu hỏi/bài tập thực hành)
  4. Hoạt động 4: Vận dụng
IV. HƯỚNG DẪN TỰ HỌC VÀ ĐÁNH GIÁ`;

    try {
      const text = await aiGenerate(apiKey, model, prompt);
      setResultText(text);
      onNotify("Đã soạn xong giáo án chuẩn CV 5512 bằng Gemini AI!");
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleExportWord = async () => {
    if (!resultText.trim()) return;
    const paragraphs: DocParagraph[] = resultText.split(/\r?\n/).map((line) => {
      const t = line.trim();
      const isHeading = /^(I\.|II\.|III\.|IV\.|1\.|2\.|3\.|4\.)/.test(t);
      return {
        text: line,
        heading: isHeading,
        bold: isHeading,
      };
    });
    const safeFile = lessonName.replace(/[\\/:*?"<>|]/g, "_").slice(0, 60);
    const saved = await exportWordDocx(
      "LopHocTin_GiaoAn",
      `GiaoAn_${safeFile}.docx`,
      `KẾ HOẠCH BÀI DẠY: ${lessonName.toUpperCase()} (${grade})`,
      paragraphs
    );
    onNotify(`Đã xuất tệp Word: ${saved}`);
  };

  const handleExportPptx = async () => {
    if (!resultText.trim()) return;
    // Build clean slides from major sections of the generated lesson plan
    const lines = resultText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const slides: SlideData[] = [
      {
        title: lessonName,
        bullets: [
          `Cấp/Lớp: ${grade}`,
          `Bộ sách: ${book} • Thời lượng: ${periods}`,
          "Bài giảng điện tử thiết kế bằng Lớp Học Tin (by thanhpv)",
        ],
      },
    ];

    let curTitle = "Nội dung trọng tâm";
    let curBullets: string[] = [];
    for (const line of lines) {
      if (/^(I\.|II\.|III\.|IV\.|Hoạt động \d|1\. Hoạt động|2\. Hoạt động|3\. Hoạt động|4\. Hoạt động)/i.test(line)) {
        if (curBullets.length > 0) {
          slides.push({ title: curTitle, bullets: curBullets.slice(0, 6) });
          curBullets = [];
        }
        curTitle = line.slice(0, 80);
      } else if (curBullets.length < 6) {
        curBullets.push(line.replace(/^[-•*]\s*/, "").slice(0, 140));
      }
    }
    if (curBullets.length > 0) {
      slides.push({ title: curTitle, bullets: curBullets.slice(0, 6) });
    }

    const safeFile = lessonName.replace(/[\\/:*?"<>|]/g, "_").slice(0, 60);
    const saved = await exportPowerpointPptx(
      "LopHocTin_GiaoAn",
      `BaiGiang_${safeFile}.pptx`,
      lessonName,
      slides
    );
    onNotify(`Đã xuất bài giảng PowerPoint (${slides.length} slide): ${saved}`);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[86vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5" />
            <div>
              <h2 className="font-bold text-base">Soạn giáo án AI chuẩn Công văn 5512</h2>
              <p className="text-xs text-emerald-100">
                Tích hợp Gemini AI • Xuất trực tiếp Word (.docx) & PowerPoint (.pptx) không cần MS Office
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 grid md:grid-cols-12 min-h-0">
          {/* Left Form */}
          <div className="md:col-span-5 border-r border-slate-200 dark:border-slate-800 p-5 overflow-y-auto space-y-3.5 bg-slate-50/70 dark:bg-slate-950/30">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1 flex-wrap">
                  <span>Gemini API Key (lấy miễn phí tại</span>
                  <button
                    type="button"
                    onClick={() => void openExternalUrl("https://aistudio.google.com/apikey")}
                    className="text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-0.5 font-extrabold"
                    title="Bấm để mở trang lấy Gemini API Key miễn phí"
                  >
                    aistudio.google.com <ExternalLink className="w-3 h-3" />
                  </button>
                  <span>)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowApiGuide((v) => !v)}
                  className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-[10.5px] font-bold inline-flex items-center gap-1"
                  title="Xem hướng dẫn từng bước lấy Gemini API Key miễn phí"
                >
                  <HelpCircle className="w-3 h-3" /> Hướng dẫn
                </button>
              </div>
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full pl-3 pr-9 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  title={showKey ? "Ẩn API Key" : "Hiện API Key"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>

              {showApiGuide && (
                <div className="mt-2 p-3 rounded-2xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[11px] text-slate-700 dark:text-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between font-bold text-blue-800 dark:text-cyan-300">
                    <span>Hướng dẫn lấy Gemini API Key miễn phí (4 bước):</span>
                    <button
                      type="button"
                      onClick={() => setShowApiGuide(false)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <ol className="list-decimal pl-4 space-y-1 leading-relaxed">
                    <li>
                      Bấm vào{" "}
                      <button
                        type="button"
                        onClick={() => void openExternalUrl("https://aistudio.google.com/apikey")}
                        className="text-blue-600 dark:text-cyan-400 font-bold underline"
                      >
                        aistudio.google.com/apikey
                      </button>{" "}
                      và đăng nhập bằng tài khoản <strong>Gmail</strong> của thầy/cô.
                    </li>
                    <li>
                      Bấm nút xanh <strong>Create API key</strong> (Tạo khóa API) → chọn <strong>Create API key in new project</strong>.
                    </li>
                    <li>
                      Chờ 2 giây hiện ra chuỗi bắt đầu bằng <code>AIzaSy...</code> → bấm nút <strong>Copy</strong>.
                    </li>
                    <li>
                      Quay lại đây, dán (<code>Ctrl+V</code>) vào ô <strong>Gemini API Key</strong> phía trên. Phần mềm sẽ tự động lưu lại cho những lần soạn giáo án sau!
                    </li>
                  </ol>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400">
                    Mô hình AI
                  </label>
                  <button
                    type="button"
                    disabled={loadingModels}
                    onClick={() => void handleRefreshModels()}
                    title="Tải danh sách mô hình Gemini mới nhất từ Google bằng API Key của bạn"
                    className="text-[10px] font-bold text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-0.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingModels ? "animate-spin" : ""}`} />
                    {loadingModels ? "Đang tải..." : "Tải mới nhất"}
                  </button>
                </div>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {!modelsList.some((m) => m.id === model) && (
                    <option value={model}>{model}</option>
                  )}
                  {modelsList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.display_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Thời lượng
                </label>
                <input
                  value={periods}
                  onChange={(e) => setPeriods(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Cấp / Lớp
                </label>
                <input
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Bộ sách
                </label>
                <select
                  value={book}
                  onChange={(e) => setBook(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option>Kết nối tri thức với cuộc sống</option>
                  <option>Chân trời sáng tạo</option>
                  <option>Cánh diều</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                Tên bài học
              </label>
              <input
                value={lessonName}
                onChange={(e) => setLessonName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                Yêu cầu bổ sung
              </label>
              <textarea
                rows={3}
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                className="w-full p-3 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGenerate}
              className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {busy ? "AI đang soạn giáo án..." : "Soạn giáo án bằng AI"}
            </button>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                ❌ {error}
              </div>
            )}
          </div>

          {/* Right Preview & Export */}
          <div className="md:col-span-7 p-5 flex flex-col gap-3 min-h-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Nội dung giáo án (có thể chỉnh sửa trực tiếp trước khi xuất file)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!resultText.trim()}
                  onClick={handleExportWord}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" /> Xuất Word (.docx)
                </button>
                <button
                  type="button"
                  disabled={!resultText.trim()}
                  onClick={handleExportPptx}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Presentation className="w-3.5 h-3.5" /> Xuất PowerPoint (.pptx)
                </button>
              </div>
            </div>

            <textarea
              value={resultText}
              onChange={(e) => setResultText(e.target.value)}
              placeholder="Bấm 'Soạn giáo án bằng AI' ở cột bên trái (hoặc dán nội dung giáo án của bạn vào đây để xuất thẳng ra Word & PowerPoint)..."
              className="flex-1 w-full p-4 rounded-2xl text-xs leading-relaxed bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 outline-none resize-none font-sans"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
