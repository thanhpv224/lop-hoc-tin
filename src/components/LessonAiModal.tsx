// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — AI Lesson Planner (CV 5512) + Word/PowerPoint Exporter

import React, { useState } from "react";
import { FileText, Presentation, Sparkles, X, Loader2 } from "lucide-react";
import {
  aiGenerate,
  exportPowerpointPptx,
  exportWordDocx,
  type DocParagraph,
  type SlideData,
} from "../lib/tauri";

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
  const [grade, setGrade] = useState("Lớp 6 (THCS)");
  const [book, setBook] = useState("Kết nối tri thức với cuộc sống");
  const [lessonName, setLessonName] = useState("Bài 1: Thông tin và dữ liệu");
  const [periods, setPeriods] = useState("2 tiết");
  const [extra, setExtra] = useState("Tích hợp hoạt động thực hành trên máy tính và câu hỏi khởi động hấp dẫn.");

  const [busy, setBusy] = useState(false);
  const [resultText, setResultText] = useState("");
  const [error, setError] = useState<string | null>(null);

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
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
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
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                Gemini API Key (lấy miễn phí tại aistudio.google.com)
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Mô hình AI
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash (Nhanh)</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro (Chuyên sâu)</option>
                  <option value="gemini-2.0-flash">gemini-2.0-flash</option>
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
