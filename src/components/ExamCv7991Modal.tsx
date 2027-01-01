// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — CV 7991 Exam Builder, Question Bank & Live LAN Exam Runner

import React, { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  Library,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  loadQuestionBank,
  saveQuestionBank,
  type BankQuestion,
  type CognitiveLevel,
} from "../data/questionBank";
import {
  aiGenerate,
  exportWordDocx,
  listenEvent,
  sendClassroomCommand,
  type DocParagraph,
} from "../lib/tauri";

interface ExamSubmission {
  machine_name: string;
  student_name: string;
  score10: number;
  correct: number;
  total: number;
  time: string;
}

interface ExamCv7991ModalProps {
  initialTab?: "bank" | "cv7991" | "lan_exam";
  targetIds: string[];
  apiKey: string;
  model: string;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export const ExamCv7991Modal: React.FC<ExamCv7991ModalProps> = ({
  initialTab = "cv7991",
  targetIds,
  apiKey,
  model,
  onNotify,
  onClose,
}) => {
  const [tab, setTab] = useState<"bank" | "cv7991" | "lan_exam">(initialTab);
  const [bank, setBank] = useState<BankQuestion[]>(loadQuestionBank);

  // Add question form
  const [newPrompt, setNewPrompt] = useState("");
  const [newGrade, setNewGrade] = useState("THCS");
  const [newTopic, setNewTopic] = useState("Tin học cơ bản");
  const [newLevel, setNewLevel] = useState<CognitiveLevel>("biet");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctIdx, setCorrectIdx] = useState(0);
  const [aiBusy, setAiBusy] = useState(false);

  // CV 7991 Exam builder settings
  const [schoolName, setSchoolName] = useState("TRƯỜNG TH&THCS ...");
  const [examTitle, setExamTitle] = useState("KIỂM TRA ĐỊNH KỲ MÔN TIN HỌC — HỌC KỲ I");
  const [examTime, setExamTime] = useState(45);
  const [mcqCount, setMcqCount] = useState(6);
  const [tfCount, setTfCount] = useState(2);
  const [essayCount, setEssayCount] = useState(2);

  // Live LAN exam state
  const [lanExamRunning, setLanExamRunning] = useState(false);
  const [lanMinutes, setLanMinutes] = useState(15);
  const [shuffleExam, setShuffleExam] = useState(true);
  const [safeExam, setSafeExam] = useState(true);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    (async () => {
      unsub = await listenEvent<ExamSubmission>("exam-submitted", (sub) => {
        setSubmissions((prev) => [sub, ...prev]);
        onNotify(`📝 ${sub.student_name || sub.machine_name} đã nộp bài: ${sub.score10}/10 điểm`);
      });
    })();
    return () => unsub?.();
  }, [onNotify]);

  const updateBank = (next: BankQuestion[]) => {
    setBank(next);
    saveQuestionBank(next);
  };

  const handleAddQuestion = () => {
    if (!newPrompt.trim() || !optA.trim() || !optB.trim()) return;
    const q: BankQuestion = {
      id: "q_" + Date.now(),
      grade: newGrade,
      topic: newTopic,
      kind: "mcq",
      level: newLevel,
      prompt: newPrompt.trim(),
      options: [optA.trim(), optB.trim(), optC.trim() || "Phương án C", optD.trim() || "Phương án D"],
      answerIndex: correctIdx,
    };
    updateBank([q, ...bank]);
    setNewPrompt("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
    onNotify("Đã thêm câu hỏi vào Ngân hàng câu hỏi!");
  };

  const handleAiGenerateQuestions = async () => {
    setAiBusy(true);
    try {
      const prompt = `Tạo 3 câu hỏi trắc nghiệm môn Tin học cấp ${newGrade}, chủ đề "${newTopic}" chuẩn CV 7991. Trả về ĐÚNG định dạng JSON array (không bọc markdown):
[{"prompt":"...","level":"biet","options":["A","B","C","D"],"answerIndex":0}]`;
      const raw = await aiGenerate(apiKey, model, prompt);
      const match = raw.match(/\[[\s\S]*\]/);
      if (!match) throw new Error("AI không trả về đúng mảng JSON câu hỏi");
      const arr = JSON.parse(match[0]) as Array<{
        prompt: string;
        level?: CognitiveLevel;
        options: string[];
        answerIndex: number;
      }>;
      const added: BankQuestion[] = arr.map((item, i) => ({
        id: `ai_${Date.now()}_${i}`,
        grade: newGrade,
        topic: newTopic,
        kind: "mcq",
        level: item.level || "hieu",
        prompt: item.prompt,
        options: item.options.slice(0, 4),
        answerIndex: Math.min(3, Math.max(0, item.answerIndex || 0)),
      }));
      updateBank([...added, ...bank]);
      onNotify(`Gemini AI đã tạo thành công ${added.length} câu hỏi mới!`);
    } catch (err) {
      onNotify(`Lỗi tạo câu hỏi AI: ${String(err)}`);
    } finally {
      setAiBusy(false);
    }
  };

  const handleExportCv7991Word = async () => {
    const mcqs = bank.filter((q) => q.kind === "mcq").slice(0, mcqCount);
    const tfs = bank.filter((q) => q.kind === "tf").slice(0, tfCount);
    const essays = bank.filter((q) => q.kind === "essay").slice(0, essayCount);

    const paragraphs: DocParagraph[] = [
      { text: `${schoolName} — Thời gian làm bài: ${examTime} phút`, center: true, bold: true },
      { text: "ĐỀ KIỂM TRA ĐỊNH KỲ CHUẨN CÔNG VĂN 7991/BGDĐT", center: true, heading: true },
      { text: "I. PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn", heading: true },
    ];

    mcqs.forEach((q, idx) => {
      paragraphs.push({ text: `Câu ${idx + 1}. ${q.prompt}`, bold: true });
      const labels = ["A", "B", "C", "D"];
      q.options.forEach((o, j) => {
        paragraphs.push({ text: `   ${labels[j]}. ${o}` });
      });
    });

    if (tfs.length > 0) {
      paragraphs.push({ text: "II. PHẦN II. Câu trắc nghiệm Đúng / Sai", heading: true });
      tfs.forEach((q, idx) => {
        paragraphs.push({ text: `Câu ${idx + 1}. ${q.prompt}`, bold: true });
        q.options.forEach((o) => paragraphs.push({ text: `   ${o}` }));
      });
    }

    if (essays.length > 0) {
      paragraphs.push({ text: "III. PHẦN III. Tự luận / Thực hành", heading: true });
      essays.forEach((q, idx) => {
        paragraphs.push({ text: `Câu ${idx + 1}. ${q.prompt}`, bold: true });
      });
    }

    // Matrix & Answer Key
    paragraphs.push({ text: "------------------------------------------------------------", center: true });
    paragraphs.push({ text: "MA TRẬN ĐẶC TẢ & HƯỚNG DẪN CHẤM (CV 7991)", heading: true, center: true });
    paragraphs.push({
      text: `Tỷ lệ mức độ nhận thức: Nhận biết (40%) • Thông hiểu (30%) • Vận dụng (30%). Tổng số câu: ${mcqs.length} TNKQ + ${tfs.length} Đúng/Sai + ${essays.length} Tự luận.`,
    });

    const labels = ["A", "B", "C", "D"];
    paragraphs.push({
      text:
        "Đáp án Phần I: " +
        mcqs.map((q, i) => `${i + 1}-${labels[q.answerIndex ?? 0]}`).join(" | "),
      bold: true,
    });
    tfs.forEach((q, i) => {
      paragraphs.push({
        text: `Đáp án Phần II - Câu ${i + 1}: ${(q.tfAnswers || [])
          .map((v, j) => `${String.fromCharCode(97 + j)}-${v ? "Đúng" : "Sai"}`)
          .join(", ")}`,
      });
    });
    essays.forEach((q, i) => {
      paragraphs.push({ text: `Gợi ý Phần III - Câu ${i + 1}: ${q.essayGuide || ""}` });
    });

    const saved = await exportWordDocx(
      "LopHocTin_DeThi",
      `De_CV7991_${Date.now()}.docx`,
      examTitle,
      paragraphs
    );
    onNotify(`Đã xuất Đề + Ma trận + Đáp án CV 7991 ra Word: ${saved}`);
  };

  const handleStartLanExam = async () => {
    const mcqs = bank.filter((q) => q.kind === "mcq").slice(0, mcqCount);
    if (mcqs.length === 0) {
      onNotify("Ngân hàng chưa có câu hỏi trắc nghiệm nào!");
      return;
    }
    setSubmissions([]);
    setLanExamRunning(true);
    await sendClassroomCommand(targetIds, "exam_start", {
      title: examTitle,
      minutes: lanMinutes,
      shuffle: shuffleExam,
      safe_mode: safeExam,
      questions: mcqs.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options,
        answerIndex: q.answerIndex ?? 0,
      })),
    });
    onNotify(
      `Đã phát đề kiểm tra (${mcqs.length} câu, ${lanMinutes} phút${
        shuffleExam ? ", trộn đề riêng từng máy" : ""
      }${safeExam ? ", Phòng thi an toàn" : ""}) xuống ${targetIds.length} máy!`
    );
  };

  const handleStopLanExam = async () => {
    setLanExamRunning(false);
    await sendClassroomCommand([], "exam_stop", {});
    onNotify("Đã kết thúc phiên kiểm tra trên toàn phòng máy.");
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
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5" />
            <div>
              <h2 className="font-bold text-base">
                Kiểm tra định kỳ chuẩn CV 7991 & Ngân hàng câu hỏi
              </h2>
              <p className="text-xs text-blue-100">
                {bank.length} câu hỏi trong ngân hàng • Xuất Word chuẩn CV 7991 • Thi LAN chấm điểm tự động
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 dark:border-slate-800 flex gap-2">
          {[
            { id: "cv7991" as const, label: "Tạo đề chuẩn CV 7991 (Word)", icon: FileText },
            { id: "lan_exam" as const, label: "Thi trắc nghiệm LAN trực tiếp", icon: Play },
            { id: "bank" as const, label: `Ngân hàng câu hỏi (${bank.length})`, icon: Library },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 text-xs font-bold rounded-t-xl flex items-center gap-1.5 border-b-2 transition-colors ${
                  tab === t.id
                    ? "border-blue-600 text-blue-700 dark:text-blue-400 bg-blue-50/60 dark:bg-blue-950/30"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "cv7991" && (
            <div className="max-w-3xl space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Tên trường</label>
                  <input
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">
                    Thời gian làm bài (phút)
                  </label>
                  <input
                    type="number"
                    value={examTime}
                    onChange={(e) => setExamTime(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Tiêu đề đề kiểm tra</label>
                <input
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/50">
                  <div className="text-xs font-bold text-blue-800 dark:text-blue-300">
                    Phần I: Trắc nghiệm 4 lựa chọn
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={mcqCount}
                    onChange={(e) => setMcqCount(Number(e.target.value))}
                    className="mt-2 w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                  />
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50">
                  <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Phần II: Trắc nghiệm Đúng / Sai
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={tfCount}
                    onChange={(e) => setTfCount(Number(e.target.value))}
                    className="mt-2 w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                  />
                </div>
                <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-800/50">
                  <div className="text-xs font-bold text-purple-800 dark:text-purple-300">
                    Phần III: Tự luận / Thực hành
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={essayCount}
                    onChange={(e) => setEssayCount(Number(e.target.value))}
                    className="mt-2 w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportCv7991Word}
                className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center gap-2 shadow-lg shadow-blue-600/20"
              >
                <FileText className="w-4 h-4" /> Xuất Đề + Ma trận đặc tả + Đáp án CV 7991 (.docx)
              </button>
            </div>
          )}

          {tab === "lan_exam" && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <div className="text-xs font-bold text-slate-500">Số câu trắc nghiệm</div>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={mcqCount}
                      onChange={(e) => setMcqCount(Number(e.target.value))}
                      className="mt-1 w-24 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500">Thời gian (phút)</div>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={lanMinutes}
                      onChange={(e) => setLanMinutes(Number(e.target.value))}
                      className="mt-1 w-24 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 text-xs">
                    <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={shuffleExam}
                        onChange={(e) => setShuffleExam(e.target.checked)}
                        className="rounded text-blue-600"
                      />
                      🔀 Trộn câu hỏi &amp; đáp án riêng cho từng máy
                    </label>
                    <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={safeExam}
                        onChange={(e) => setSafeExam(e.target.checked)}
                        className="rounded text-rose-600"
                      />
                      🛡️ Phòng thi an toàn (cảnh báo rời cửa sổ &amp; chống copy)
                    </label>
                  </div>
                </div>

                {!lanExamRunning ? (
                  <button
                    type="button"
                    onClick={handleStartLanExam}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-md"
                  >
                    <Play className="w-4 h-4" /> Phát đề thi xuống {targetIds.length} máy học sinh
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopLanExam}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 shadow-md"
                  >
                    <Square className="w-4 h-4" /> Kết thúc & Thu bài tất cả
                  </button>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-xs font-bold flex justify-between">
                  <span>Bảng điểm nộp bài trực tiếp ({submissions.length} bài)</span>
                  <span className="text-slate-500">Thang điểm 10</span>
                </div>
                {submissions.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Chưa có học sinh nào nộp bài.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {submissions.map((s, i) => (
                      <div key={i} className="px-4 py-2.5 flex items-center justify-between">
                        <div>
                          <span className="font-bold">{s.student_name || s.machine_name}</span>
                          <span className="text-slate-400 ml-2 font-mono">{s.machine_name}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span>
                            Đúng {s.correct}/{s.total}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-bold">
                            {s.score10.toFixed(1)} đ
                          </span>
                          <span className="text-slate-400">{s.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "bank" && (
            <div className="space-y-5">
              {/* Quick Add + AI Generate */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold">Thêm câu hỏi mới vào ngân hàng</span>
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={handleAiGenerateQuestions}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiBusy ? "AI đang tạo..." : "Tạo 3 câu bằng Gemini AI"}
                  </button>
                </div>

                <div className="grid sm:grid-cols-3 gap-2">
                  <select
                    value={newGrade}
                    onChange={(e) => setNewGrade(e.target.value)}
                    className="px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option>Tiểu học</option>
                    <option>THCS</option>
                    <option>THPT</option>
                  </select>
                  <input
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    placeholder="Chủ đề"
                    className="px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as CognitiveLevel)}
                    className="px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="biet">Mức độ: Nhận biết</option>
                    <option value="hieu">Mức độ: Thông hiểu</option>
                    <option value="vandung">Mức độ: Vận dụng</option>
                  </select>
                </div>

                <input
                  value={newPrompt}
                  onChange={(e) => setNewPrompt(e.target.value)}
                  placeholder="Nội dung câu hỏi..."
                  className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />

                <div className="grid sm:grid-cols-4 gap-2">
                  <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Đáp án A" className="px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                  <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Đáp án B" className="px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                  <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Đáp án C" className="px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                  <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Đáp án D" className="px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <span>Đáp án đúng:</span>
                    {["A", "B", "C", "D"].map((l, idx) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setCorrectIdx(idx)}
                        className={`w-7 h-7 rounded-lg font-bold ${
                          correctIdx === idx
                            ? "bg-blue-600 text-white"
                            : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi
                  </button>
                </div>
              </div>

              {/* Question list */}
              <div className="space-y-2">
                {bank.map((q, i) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold text-[10px]">
                          {q.grade} • {q.kind.toUpperCase()}
                        </span>
                        <span className="text-slate-400">{q.topic}</span>
                      </div>
                      <div className="font-semibold text-slate-800 dark:text-slate-100">
                        {i + 1}. {q.prompt}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateBank(bank.filter((x) => x.id !== q.id))}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
