// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — 60 FPS Educational Game Hub (LAN Multiplayer + Solo Preview)

import React, { useEffect, useState } from "react";
import {
  Bell,
  Binary,
  Coins,
  Gamepad2,
  Keyboard,
  Layers,
  Play,
  Square,
  Trophy,
  X,
} from "lucide-react";
import { loadQuestionBank } from "../data/questionBank";
import { listenEvent, sendClassroomCommand } from "../lib/tauri";
import { StudentActivityOverlay, type GamePayload } from "./StudentActivityOverlay";

export type GameId = "quiz" | "bell" | "millionaire" | "memory" | "binary" | "typing";

interface LeaderboardEntry {
  machine_name: string;
  student_name: string;
  score: number;
  detail: string;
  time: string;
}

interface GameHubModalProps {
  targetIds: string[];
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const GAMES: Array<{
  id: GameId;
  title: string;
  desc: string;
  badge: string;
  gradient: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: "quiz",
    title: "Đố vui tính điểm",
    desc: "Trả lời nhanh câu hỏi từ ngân hàng — đúng và nhanh nhận điểm thưởng cao.",
    badge: "Mọi cấp học",
    gradient: "from-blue-600 to-cyan-600",
    icon: Trophy,
  },
  {
    id: "bell",
    title: "Rung chuông vàng",
    desc: "Trả lời sai là dừng cuộc chơi — tìm nhà vô địch xuất sắc nhất lớp.",
    badge: "Thi đấu lớp",
    gradient: "from-amber-500 to-orange-600",
    icon: Bell,
  },
  {
    id: "millionaire",
    title: "Ai là triệu phú",
    desc: "Ghế nóng Tin học kèm quyền trợ giúp 50:50 và thang điểm leo mốc.",
    badge: "Hấp dẫn",
    gradient: "from-indigo-600 to-purple-700",
    icon: Coins,
  },
  {
    id: "memory",
    title: "Lật thẻ ghép đôi",
    desc: "Luyện trí nhớ — lật thẻ ghép đúng cặp khái niệm Tin học và ý nghĩa.",
    badge: "Tiểu học & THCS",
    gradient: "from-teal-600 to-emerald-600",
    icon: Layers,
  },
  {
    id: "binary",
    title: "Mật mã nhị phân",
    desc: "Bật/tắt 8 bóng đèn bit (128 → 1) để tạo chính xác số thập phân yêu cầu.",
    badge: "THCS & THPT",
    gradient: "from-slate-700 to-cyan-700",
    icon: Binary,
  },
  {
    id: "typing",
    title: "Luyện gõ phím tốc độ",
    desc: "Đo tốc độ gõ phím (WPM) & độ chính xác với các từ khóa Tin học chuẩn.",
    badge: "Thực hành nhanh",
    gradient: "from-rose-600 to-pink-600",
    icon: Keyboard,
  },
];

export const GameHubModal: React.FC<GameHubModalProps> = ({
  targetIds,
  onNotify,
  onClose,
}) => {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [previewPayload, setPreviewPayload] = useState<GamePayload | null>(null);
  const [scores, setScores] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    (async () => {
      unsub = await listenEvent<LeaderboardEntry>("game-answer", (entry) => {
        setScores((prev) => {
          const rest = prev.filter((x) => x.machine_name !== entry.machine_name);
          return [...rest, entry].sort((a, b) => b.score - a.score);
        });
      });
    })();
    return () => unsub?.();
  }, []);

  const buildPayload = (gameId: GameId): GamePayload => {
    const mcqs = loadQuestionBank()
      .filter((q) => q.kind === "mcq")
      .slice(0, 8)
      .map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options,
        answerIndex: q.answerIndex ?? 0,
      }));
    const meta = GAMES.find((g) => g.id === gameId)!;
    return {
      gameId,
      title: meta.title,
      questions: mcqs,
    };
  };

  const handleLaunchLan = async (gameId: GameId) => {
    const payload = buildPayload(gameId);
    setScores([]);
    setActiveGame(gameId);
    await sendClassroomCommand(targetIds, "game_start", payload as unknown as Record<string, unknown>);
    onNotify(`🎮 Đã phát trò chơi "${payload.title}" tới ${targetIds.length} máy học sinh!`);
  };

  const handleStopLan = async () => {
    setActiveGame(null);
    await sendClassroomCommand([], "game_stop", {});
    onNotify("Đã kết thúc trò chơi trên toàn phòng máy.");
  };

  if (previewPayload) {
    return (
      <StudentActivityOverlay
        game={previewPayload}
        exam={null}
        studentName="Giáo viên (Chơi thử)"
        onFinishGame={() => setPreviewPayload(null)}
        onFinishExam={() => {}}
      />
    );
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[85vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-5 h-5" />
            <div>
              <h2 className="font-bold text-base">Kho Trò Chơi Học Tập Tin Học (60 FPS)</h2>
              <p className="text-xs text-emerald-100">
                Phát đồng loạt tới {targetIds.length} máy học sinh qua LAN • Bảng xếp hạng trực tiếp
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeGame && (
              <button
                type="button"
                onClick={handleStopLan}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5" /> Dừng trò chơi
              </button>
            )}
            <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 6 Game Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {GAMES.map((g) => {
              const Icon = g.icon;
              const isRunning = activeGame === g.id;
              return (
                <div
                  key={g.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between bg-white dark:bg-slate-900 transition-all ${
                    isRunning
                      ? "border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg"
                      : "border-slate-200 dark:border-slate-800 hover:shadow-md"
                  }`}
                >
                  <div>
                    <div className={`p-4 bg-gradient-to-r ${g.gradient} text-white flex items-center justify-between`}>
                      <Icon className="w-7 h-7" />
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                        {g.badge}
                      </span>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <h3 className="font-bold text-sm">{g.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {g.desc}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLaunchLan(g.id)}
                      className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5" /> Phát cho lớp
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewPayload(buildPayload(g.id))}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold"
                    >
                      Chơi thử
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Leaderboard */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" /> Bảng xếp hạng trực tiếp ({scores.length} máy)
              </span>
              <span className="text-slate-500">Cập nhật tự động qua LAN</span>
            </div>
            {scores.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Chọn 1 trò chơi và bấm "Phát cho lớp" — điểm của học sinh sẽ hiện trực tiếp tại đây!
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {scores.map((s, idx) => (
                  <div key={s.machine_name} className="px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-extrabold text-[11px] ${
                          idx === 0
                            ? "bg-amber-400 text-slate-900"
                            : idx === 1
                            ? "bg-slate-300 text-slate-900"
                            : idx === 2
                            ? "bg-amber-700 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div>
                        <span className="font-bold">{s.student_name || s.machine_name}</span>
                        <span className="text-slate-400 ml-2 font-mono">{s.machine_name}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-slate-500">{s.detail}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-bold">
                        {s.score} điểm
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
