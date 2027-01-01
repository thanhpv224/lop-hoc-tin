// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Student Fullscreen Exam & 60 FPS Game Runner

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, Sparkles, Trophy, X } from "lucide-react";
import { studentSendEvent } from "../lib/tauri";

export interface SimpleQuestion {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
}

export interface ExamPayload {
  title: string;
  minutes: number;
  shuffle?: boolean;
  safe_mode?: boolean;
  questions: SimpleQuestion[];
}

export interface GamePayload {
  gameId: "quiz" | "bell" | "millionaire" | "memory" | "binary" | "typing";
  title: string;
  questions: SimpleQuestion[];
}

interface StudentActivityOverlayProps {
  exam: ExamPayload | null;
  game: GamePayload | null;
  studentName: string;
  onFinishExam: () => void;
  onFinishGame: () => void;
}

const MEMORY_PAIRS = [
  { id: "cpu", a: "CPU", b: "Bộ xử lý trung tâm" },
  { id: "ram", a: "RAM", b: "Bộ nhớ truy cập ngẫu nhiên" },
  { id: "lan", a: "LAN", b: "Mạng cục bộ" },
  { id: "bit", a: "Bit", b: "Đơn vị thông tin nhỏ nhất" },
  { id: "sql", a: "SQL", b: "Ngôn ngữ truy vấn CSDL" },
  { id: "html", a: "HTML", b: "Ngôn ngữ tạo trang web" },
];

const TYPING_WORDS = [
  "thuat toan",
  "nhi phan",
  "lap trinh",
  "mang lan",
  "an toan thong tin",
  "bang tinh",
  "co so du lieu",
  "trinh chieu",
  "lop hoc tin",
  "may tinh",
];

export const StudentActivityOverlay: React.FC<StudentActivityOverlayProps> = ({
  exam,
  game,
  studentName,
  onFinishExam,
  onFinishGame,
}) => {
  // === EXAM STATE ===
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState((exam?.minutes ?? 15) * 60);
  const [examResult, setExamResult] = useState<{ score10: number; correct: number; total: number } | null>(null);
  const [examCode] = useState(() => Math.floor(100 + Math.random() * 900));
  const [leaveCount, setLeaveCount] = useState(0);

  // Shuffle questions & answer options uniquely per student PC when exam.shuffle is enabled
  const preparedQuestions = useMemo(() => {
    if (!exam) return [];
    const list = exam.questions.map((q) => {
      if (!exam.shuffle) return q;
      const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answerIndex }));
      for (let i = indexed.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
      }
      return {
        ...q,
        options: indexed.map((x) => x.text),
        answerIndex: indexed.findIndex((x) => x.isCorrect),
      };
    });
    if (exam.shuffle) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    }
    return list;
  }, [exam]);

  // Safe Exam anti-cheat watcher: alerts Teacher if student leaves exam window
  useEffect(() => {
    if (!exam?.safe_mode || examResult) return;
    const handleLeave = () => {
      setLeaveCount((prev) => {
        const next = prev + 1;
        void studentSendEvent("student_issue", {
          category: "🛡️ Cảnh báo phòng thi",
          detail: `Học sinh (${studentName}) vừa rời khỏi cửa sổ bài thi (lần ${next})`,
        });
        return next;
      });
    };
    const onVis = () => {
      if (document.hidden) handleLeave();
    };
    window.addEventListener("blur", handleLeave);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("blur", handleLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [exam?.safe_mode, examResult, studentName]);

  // === QUIZ / BELL / MILLIONAIRE STATE ===
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [gameDone, setGameDone] = useState(false);
  const [eliminated, setEliminated] = useState(false);
  const [hiddenOpts, setHiddenOpts] = useState<number[]>([]);
  const [used5050, setUsed5050] = useState(false);

  // === MEMORY STATE ===
  const memoryDeck = useMemo(() => {
    const cards = MEMORY_PAIRS.flatMap((p) => [
      { key: p.id + "_a", pairId: p.id, text: p.a },
      { key: p.id + "_b", pairId: p.id, text: p.b },
    ]);
    return cards.sort(() => Math.random() - 0.5);
  }, [game?.gameId]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  // === BINARY LAMP STATE ===
  const [binTarget, setBinTarget] = useState(() => Math.floor(Math.random() * 63) + 5);
  const [bits, setBits] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [binRound, setBinRound] = useState(1);

  // === TYPING STATE ===
  const [typeIdx, setTypeIdx] = useState(0);
  const [typeInput, setTypeInput] = useState("");
  const [typeStart, setTypeStart] = useState<number>(() => Date.now());

  // Exam countdown timer
  useEffect(() => {
    if (!exam || examResult) return;
    setSecondsLeft(exam.minutes * 60);
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [exam, examResult]);

  const submitExam = async () => {
    if (!exam) return;
    let correct = 0;
    preparedQuestions.forEach((q) => {
      if (answers[q.id] === q.answerIndex) correct++;
    });
    const total = preparedQuestions.length || 1;
    const score10 = Math.round((correct / total) * 100) / 10;
    setExamResult({ score10, correct, total });
    await studentSendEvent("exam_submit", {
      student_name: studentName,
      score10,
      correct,
      total,
      exam_code: examCode,
    });
  };

  const reportScore = async (finalScore: number, detail: string) => {
    await studentSendEvent("game_answer", {
      student_name: studentName,
      score: finalScore,
      detail,
    });
  };

  // ==================== EXAM VIEW ====================
  if (exam) {
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
    const ss = String(secondsLeft % 60).padStart(2, "0");
    return (
      <div
        onCopy={(e) => {
          if (exam.safe_mode) e.preventDefault();
        }}
        onContextMenu={(e) => {
          if (exam.safe_mode) e.preventDefault();
        }}
        className="fixed inset-0 z-50 bg-slate-50 dark:bg-slate-950 flex flex-col select-none"
      >
        <div className="px-6 py-3.5 bg-blue-700 text-white flex items-center justify-between">
          <div>
            <h1 className="font-bold text-sm flex items-center gap-2">
              {exam.title}
              {exam.shuffle && (
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-mono">
                  Mã đề #{examCode}
                </span>
              )}
              {exam.safe_mode && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/90 text-[10px] font-bold">
                  🛡️ Phòng thi an toàn
                </span>
              )}
            </h1>
            <p className="text-xs text-blue-100">
              Học sinh: {studentName || "Máy học sinh"}
              {leaveCount > 0 && ` • ⚠️ Đã cảnh báo rời cửa sổ ${leaveCount} lần`}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="px-3 py-1 rounded-xl bg-white/15 font-mono font-bold text-sm flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> {mm}:{ss}
            </span>
            {!examResult && (
              <button
                type="button"
                onClick={submitExam}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold"
              >
                Nộp bài ngay
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 max-w-3xl w-full mx-auto space-y-4">
          {examResult ? (
            <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-lg mt-10">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-extrabold">Đã nộp bài thành công!</h2>
              <div className="text-4xl font-black text-blue-600">{examResult.score10.toFixed(1)} / 10</div>
              <p className="text-xs text-slate-500">
                Số câu đúng: {examResult.correct}/{examResult.total} • Điểm đã tự động gửi về máy Giáo viên.
              </p>
              <button
                type="button"
                onClick={onFinishExam}
                className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                Đóng màn hình kiểm tra
              </button>
            </div>
          ) : (
            preparedQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="font-bold text-sm">
                  Câu {idx + 1}. {q.prompt}
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => {
                    const picked = answers[q.id] === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl text-xs font-medium border transition-all ${
                          picked
                            ? "border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 font-bold"
                            : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <strong>{String.fromCharCode(65 + oi)}.</strong> {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (!game) return null;

  // ==================== GAME VIEWS ====================
  const renderGameBody = () => {
    if (gameDone) {
      return (
        <div className="text-center space-y-4 py-12">
          <Trophy className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
          <h2 className="text-2xl font-extrabold">
            {eliminated ? "Rất tiếc! Bạn đã dừng cuộc chơi" : "Xuất sắc! Hoàn thành trò chơi"}
          </h2>
          <div className="text-4xl font-black text-emerald-500">{score} điểm</div>
          <p className="text-xs text-slate-500">Điểm của bạn đã được gửi lên bảng xếp hạng của lớp!</p>
          <button
            type="button"
            onClick={onFinishGame}
            className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            Thoát trò chơi
          </button>
        </div>
      );
    }

    // 1. Quiz / Bell / Millionaire
    if (game.gameId === "quiz" || game.gameId === "bell" || game.gameId === "millionaire") {
      const q = game.questions[qIdx];
      if (!q) {
        setGameDone(true);
        return null;
      }
      const handlePick = async (oi: number) => {
        const right = oi === q.answerIndex;
        const nextScore = right ? score + (game.gameId === "millionaire" ? 200 : 100) : score;
        setScore(nextScore);
        setHiddenOpts([]);
        await reportScore(nextScore, `Câu ${qIdx + 1}/${game.questions.length}`);

        if (!right && game.gameId === "bell") {
          setEliminated(true);
          setGameDone(true);
          return;
        }
        if (qIdx + 1 >= game.questions.length) {
          setGameDone(true);
        } else {
          setQIdx(qIdx + 1);
        }
      };

      const use5050 = () => {
        if (used5050) return;
        const wrongs = [0, 1, 2, 3].filter((i) => i !== q.answerIndex);
        setHiddenOpts(wrongs.slice(0, 2));
        setUsed5050(true);
      };

      return (
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>
              Câu {qIdx + 1} / {game.questions.length}
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-600">
              Điểm: {score}
            </span>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-base font-bold text-center shadow-sm">
            {q.prompt}
          </div>

          {game.gameId === "millionaire" && (
            <div className="flex justify-center">
              <button
                type="button"
                disabled={used5050}
                onClick={use5050}
                className="px-4 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold"
              >
                ✨ Trợ giúp 50:50 {used5050 ? "(Đã dùng)" : ""}
              </button>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            {q.options.map((opt, oi) =>
              hiddenOpts.includes(oi) ? (
                <div key={oi} className="p-4 rounded-2xl border border-dashed border-slate-300 opacity-30" />
              ) : (
                <button
                  key={oi}
                  type="button"
                  onClick={() => handlePick(oi)}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-left text-sm font-semibold transition-all"
                >
                  <span className="inline-block w-6 h-6 rounded-lg bg-blue-600 text-white text-center leading-6 text-xs mr-2">
                    {String.fromCharCode(65 + oi)}
                  </span>
                  {opt}
                </button>
              )
            )}
          </div>
        </div>
      );
    }

    // 2. Memory Match
    if (game.gameId === "memory") {
      const clickCard = (key: string) => {
        if (flipped.length === 2 || flipped.includes(key)) return;
        const card = memoryDeck.find((c) => c.key === key);
        if (!card || matched.includes(card.pairId)) return;

        const nextFlip = [...flipped, key];
        setFlipped(nextFlip);
        if (nextFlip.length === 2) {
          setMoves((m) => m + 1);
          const c1 = memoryDeck.find((c) => c.key === nextFlip[0])!;
          const c2 = memoryDeck.find((c) => c.key === nextFlip[1])!;
          if (c1.pairId === c2.pairId) {
            const nextMatched = [...matched, c1.pairId];
            setMatched(nextMatched);
            const nextScore = nextMatched.length * 100;
            setScore(nextScore);
            setFlipped([]);
            void reportScore(nextScore, `Ghép ${nextMatched.length}/${MEMORY_PAIRS.length} cặp`);
            if (nextMatched.length === MEMORY_PAIRS.length) {
              setTimeout(() => setGameDone(true), 400);
            }
          } else {
            setTimeout(() => setFlipped([]), 750);
          }
        }
      };

      return (
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex justify-between text-xs font-bold">
            <span>Số lượt lật: {moves}</span>
            <span className="text-emerald-600">
              Đã ghép: {matched.length}/{MEMORY_PAIRS.length} cặp • {score} điểm
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {memoryDeck.map((c) => {
              const isOpen = flipped.includes(c.key) || matched.includes(c.pairId);
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => clickCard(c.key)}
                  className={`h-24 p-2 rounded-2xl border-2 text-xs font-bold transition-all ${
                    matched.includes(c.pairId)
                      ? "bg-emerald-500 text-white border-emerald-500"
                      : isOpen
                      ? "bg-white dark:bg-slate-800 border-blue-500 text-slate-900 dark:text-white"
                      : "bg-gradient-to-br from-blue-600 to-cyan-600 text-white border-transparent hover:scale-[1.02]"
                  }`}
                >
                  {isOpen ? c.text : "?"}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 3. Binary Lamp
    if (game.gameId === "binary") {
      const weights = [128, 64, 32, 16, 8, 4, 2, 1];
      const currentVal = bits.reduce((acc, b, i) => acc + b * weights[i], 0);
      const toggleBit = (i: number) => {
        const next = [...bits];
        next[i] = next[i] ? 0 : 1;
        setBits(next);
        const val = next.reduce((acc, b, idx) => acc + b * weights[idx], 0);
        if (val === binTarget) {
          const nextScore = score + 150;
          setScore(nextScore);
          void reportScore(nextScore, `Giải mã ${binRound}/5 số`);
          if (binRound >= 5) {
            setGameDone(true);
          } else {
            setBinRound((r) => r + 1);
            setBits([0, 0, 0, 0, 0, 0, 0, 0]);
            setBinTarget(Math.floor(Math.random() * 120) + 7);
          }
        }
      };

      return (
        <div className="max-w-2xl mx-auto text-center space-y-6">
          <div className="text-xs font-bold text-slate-500">
            Vòng {binRound}/5 • Điểm: {score}
          </div>
          <div className="p-6 rounded-3xl bg-slate-900 text-white space-y-2">
            <div className="text-xs text-cyan-300 uppercase font-bold">
              Bật các bóng đèn bit để tạo đúng số thập phân
            </div>
            <div className="text-5xl font-black text-amber-400">{binTarget}</div>
            <div className="text-xs text-slate-400">Giá trị hiện tại của bạn: {currentVal}</div>
          </div>
          <div className="grid grid-cols-8 gap-2">
            {weights.map((w, i) => (
              <button
                key={w}
                type="button"
                onClick={() => toggleBit(i)}
                className={`py-4 rounded-2xl border-2 font-mono font-extrabold transition-all ${
                  bits[i]
                    ? "bg-amber-400 border-amber-500 text-slate-900 shadow-lg shadow-amber-400/30"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400"
                }`}
              >
                <div className="text-xl">{bits[i]}</div>
                <div className="text-[10px] mt-1">{w}</div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    // 4. Typing Rocket
    const targetWord = TYPING_WORDS[typeIdx];
    const handleTypeChange = (val: string) => {
      setTypeInput(val);
      if (val.trim().toLowerCase() === targetWord) {
        const nextScore = score + 100;
        setScore(nextScore);
        setTypeInput("");
        const elapsedMin = Math.max(0.05, (Date.now() - typeStart) / 60000);
        const wpm = Math.round(((typeIdx + 1) * 2) / elapsedMin);
        void reportScore(nextScore, `${wpm} WPM`);
        if (typeIdx + 1 >= TYPING_WORDS.length) {
          setGameDone(true);
        } else {
          setTypeIdx(typeIdx + 1);
        }
      }
    };

    return (
      <div className="max-w-xl mx-auto text-center space-y-5">
        <div className="text-xs font-bold text-slate-500">
          Từ {typeIdx + 1}/{TYPING_WORDS.length} • Điểm: {score}
        </div>
        <div className="p-8 rounded-3xl bg-gradient-to-br from-rose-600 to-pink-600 text-white shadow-lg">
          <div className="text-xs text-rose-100 mb-2">Gõ chính xác cụm từ sau:</div>
          <div className="text-3xl font-mono font-black tracking-wide">{targetWord}</div>
        </div>
        <input
          autoFocus
          value={typeInput}
          onChange={(e) => handleTypeChange(e.target.value)}
          placeholder="Gõ vào đây..."
          className="w-full px-5 py-3.5 rounded-2xl text-center font-mono text-lg bg-white dark:bg-slate-900 border-2 border-blue-500 outline-none"
        />
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 dark:bg-slate-950 flex flex-col">
      <div className="px-6 py-3.5 bg-gradient-to-r from-blue-700 to-cyan-600 text-white flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-sm">
          <Sparkles className="w-4 h-4 text-amber-300" />
          Lớp Học Tin • {game.title}
        </div>
        <button
          type="button"
          onClick={onFinishGame}
          className="px-3 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1"
        >
          <X className="w-3.5 h-3.5" /> Thoát
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
        <div className="w-full">{renderGameBody()}</div>
      </div>
    </div>
  );
};
