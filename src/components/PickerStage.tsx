// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Synchronized 4-Style Animated Random Picker Stage (Wheel, Rocket Race, Slot Drum, Mystery Cards)

import React, { useEffect, useMemo, useState } from "react";
import { Award, Sparkles, Trophy } from "lucide-react";

export type PickerStyle = "wheel" | "race" | "slot" | "cards";

export interface PickerCandidate {
  id: string;
  name: string;
  machine: string;
}

export interface PickerPayload {
  style: PickerStyle;
  candidates: PickerCandidate[];
  winnerIndex: number;
  durationMs: number;
  seed: number;
}

const WHEEL_COLORS = [
  "#2563eb",
  "#0d9488",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#0284c7",
  "#16a34a",
  "#ca8a04",
  "#4f46e5",
  "#e11d48",
];

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function playCelebrateFanfare() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = ctx.currentTime + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  } catch {
    // ignore audio failure
  }
}

interface PickerStageProps {
  payload: PickerPayload;
  localMachineName?: string;
  onFinished?: () => void;
}

export const PickerStage: React.FC<PickerStageProps> = ({
  payload,
  localMachineName,
  onFinished,
}) => {
  const { style, candidates, winnerIndex, durationMs, seed } = payload;
  const [progress, setProgress] = useState(0); // 0 -> 1
  const [finished, setFinished] = useState(false);

  const safeCandidates = candidates.length > 0 ? candidates : [{ id: "0", name: "Học sinh", machine: "MAY-01" }];
  const safeWinnerIdx = Math.min(Math.max(0, winnerIndex), safeCandidates.length - 1);
  const winner = safeCandidates[safeWinnerIdx];

  const isLocalWinner =
    !!localMachineName &&
    winner.machine.trim().toLowerCase() === localMachineName.trim().toLowerCase();

  // Deterministic animation loop (runs identically on Teacher & all Student PCs)
  useEffect(() => {
    setProgress(0);
    setFinished(false);
    const start = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / Math.max(1000, durationMs));
      setProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        setFinished(true);
        playCelebrateFanfare();
        onFinished?.();
      }
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [seed, durationMs, style, winnerIndex, candidates.length]);

  // Ease out cubic
  const eased = 1 - Math.pow(1 - progress, 3);

  // 1. Wheel rotation angle (lands winner slice right at top pointer 270deg / 0deg)
  const wheelAngle = useMemo(() => {
    const n = safeCandidates.length;
    const sliceDeg = 360 / n;
    const targetSliceCenter = safeWinnerIdx * sliceDeg + sliceDeg / 2;
    const totalSpins = 5 * 360;
    const finalAngle = totalSpins + (360 - targetSliceCenter);
    return finalAngle * eased;
  }, [safeCandidates.length, safeWinnerIdx, eased]);

  // 2. Race lanes (up to 8 racers including winner)
  const racers = useMemo(() => {
    const rng = seededRandom(seed + 7);
    const list: Array<{ cand: PickerCandidate; isWinner: boolean; speedCurve: number }> = [];
    const indices = new Set<number>([safeWinnerIdx]);
    for (let i = 0; i < safeCandidates.length && indices.size < 8; i++) {
      indices.add(i);
    }
    Array.from(indices).forEach((idx) => {
      const isWin = idx === safeWinnerIdx;
      list.push({
        cand: safeCandidates[idx],
        isWinner: isWin,
        speedCurve: isWin ? 1.0 : 0.65 + rng() * 0.28,
      });
    });
    return list;
  }, [safeCandidates, safeWinnerIdx, seed]);

  // 3. Slot machine active index
  const slotIndex = useMemo(() => {
    if (finished) return safeWinnerIdx;
    const totalTicks = 28;
    const currentTick = Math.floor(eased * totalTicks);
    if (currentTick >= totalTicks) return safeWinnerIdx;
    const offset = (totalTicks - currentTick) % safeCandidates.length;
    return (safeWinnerIdx + offset) % safeCandidates.length;
  }, [eased, finished, safeWinnerIdx, safeCandidates.length]);

  // 4. Mystery cards (6 cards, one is winner)
  const cards = useMemo(() => {
    const rng = seededRandom(seed + 31);
    const subset: PickerCandidate[] = [winner];
    for (const c of safeCandidates) {
      if (subset.length >= 6) break;
      if (c.id !== winner.id) subset.push(c);
    }
    // Deterministic shuffle
    for (let i = subset.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [subset[i], subset[j]] = [subset[j], subset[i]];
    }
    return subset;
  }, [safeCandidates, winner, seed]);

  const activeCardIdx = useMemo(() => {
    const winPos = cards.findIndex((c) => c.id === winner.id);
    if (finished) return winPos;
    const hops = Math.floor(eased * 18);
    return (winPos + (18 - hops)) % cards.length;
  }, [cards, winner.id, finished, eased]);

  // Confetti particles when finished
  const confetti = useMemo(() => {
    const rng = seededRandom(seed + 99);
    return Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: `${5 + rng() * 90}%`,
      top: `${5 + rng() * 45}%`,
      color: WHEEL_COLORS[i % WHEEL_COLORS.length],
      delay: `${(rng() * 0.6).toFixed(2)}s`,
    }));
  }, [seed]);

  return (
    <div className="relative w-full flex flex-col items-center justify-center gap-4 select-none">
      {/* Confetti overlay on win */}
      {finished && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          {confetti.map((c) => (
            <span
              key={c.id}
              style={{
                left: c.left,
                top: c.top,
                backgroundColor: c.color,
                animationDelay: c.delay,
              }}
              className="absolute w-2.5 h-2.5 rounded-sm animate-bounce opacity-90"
            />
          ))}
        </div>
      )}

      {/* STYLE 1: SPINNING WHEEL */}
      {style === "wheel" && (
        <div className="relative flex flex-col items-center">
          {/* Top Pointer */}
          <div className="z-10 -mb-3 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-amber-400 drop-shadow-md" />
          <svg
            viewBox="0 0 320 320"
            className="w-64 h-64 sm:w-72 sm:h-72 drop-shadow-2xl"
          >
            <g transform={`rotate(${wheelAngle - 90} 160 160)`}>
              {safeCandidates.map((cand, idx) => {
                const n = safeCandidates.length;
                const angle = (2 * Math.PI) / n;
                const startA = idx * angle;
                const endA = startA + angle;
                const r = 152;
                const x1 = 160 + r * Math.cos(startA);
                const y1 = 160 + r * Math.sin(startA);
                const x2 = 160 + r * Math.cos(endA);
                const y2 = 160 + r * Math.sin(endA);
                const largeArc = angle > Math.PI ? 1 : 0;
                const d =
                  n === 1
                    ? `M 160,8 A 152,152 0 1,1 159.9,8 Z`
                    : `M 160,160 L ${x1},${y1} A ${r},${r} 0 ${largeArc},1 ${x2},${y2} Z`;
                const midDeg = ((startA + endA) / 2) * (180 / Math.PI);
                const shortLabel =
                  cand.name.length > 14 ? `${cand.name.slice(0, 13)}…` : cand.name;
                return (
                  <g key={cand.id}>
                    <path
                      d={d}
                      fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x="160"
                      y="160"
                      fill="#ffffff"
                      fontSize={n > 14 ? "9" : "11"}
                      fontWeight="700"
                      textAnchor="end"
                      dominantBaseline="middle"
                      transform={`rotate(${midDeg} 160 160) translate(136 0)`}
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
            </g>
            <circle cx="160" cy="160" r="24" fill="#ffffff" stroke="#e2e8f0" strokeWidth="4" />
            <text
              x="160"
              y="164"
              textAnchor="middle"
              fontSize="14"
              fontWeight="900"
              fill="#2563eb"
            >
              ★
            </text>
          </svg>
        </div>
      )}

      {/* STYLE 2: ROCKET RACE */}
      {style === "race" && (
        <div className="w-full max-w-xl rounded-2xl bg-slate-900/90 border border-slate-700 p-4 space-y-2.5 text-white shadow-xl">
          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300 px-1">
            <span>🚀 XUẤT PHÁT</span>
            <span>🏁 VỀ ĐÍCH</span>
          </div>
          {racers.map((r, idx) => {
            const wobble = Math.sin(progress * Math.PI * (4 + idx)) * 3 * (1 - progress);
            const pct = Math.min(
              92,
              Math.max(4, (r.isWinner ? eased * 92 : eased * 92 * r.speedCurve) + wobble)
            );
            return (
              <div
                key={r.cand.id}
                className={`relative h-9 rounded-xl overflow-hidden flex items-center px-2.5 ${
                  finished && r.isWinner
                    ? "bg-amber-500/25 ring-2 ring-amber-400"
                    : "bg-slate-800/90"
                }`}
              >
                <div className="absolute right-8 top-0 bottom-0 w-1 border-r-2 border-dashed border-amber-400/60" />
                <div
                  style={{ left: `${pct}%` }}
                  className="absolute -translate-x-1/2 flex items-center gap-1.5 transition-none"
                >
                  <span className="text-lg">{idx % 2 === 0 ? "🚀" : "🏎️"}</span>
                </div>
                <span className="relative z-10 text-xs font-bold truncate max-w-[160px] bg-slate-900/75 px-2 py-0.5 rounded-md">
                  {r.cand.name}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* STYLE 3: SLOT DRUM */}
      {style === "slot" && (
        <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 border-4 border-amber-400 p-6 shadow-2xl text-center space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
            🎰 Máy quay số ngẫu nhiên
          </div>
          <div className="py-6 px-4 rounded-2xl bg-white dark:bg-slate-950 border-2 border-amber-300 shadow-inner min-h-[112px] flex flex-col items-center justify-center">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {safeCandidates[slotIndex]?.name}
            </div>
            <div className="text-xs font-mono text-blue-600 dark:text-cyan-400 mt-1">
              {safeCandidates[slotIndex]?.machine}
            </div>
          </div>
        </div>
      )}

      {/* STYLE 4: MYSTERY CARDS */}
      {style === "cards" && (
        <div className="w-full max-w-lg grid grid-cols-3 gap-3">
          {cards.map((c, idx) => {
            const isHighlighted = idx === activeCardIdx;
            const isRevealedWinner = finished && c.id === winner.id;
            return (
              <div
                key={c.id}
                className={`h-28 rounded-2xl p-3 flex flex-col items-center justify-center text-center transition-all duration-150 border-2 ${
                  isRevealedWinner
                    ? "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 border-white scale-105 shadow-xl"
                    : isHighlighted
                    ? "bg-blue-600 text-white border-cyan-300 scale-105 shadow-lg"
                    : "bg-slate-800/90 text-slate-300 border-slate-700"
                }`}
              >
                {isRevealedWinner ? (
                  <>
                    <Trophy className="w-6 h-6 mb-1" />
                    <div className="font-extrabold text-xs leading-tight">{c.name}</div>
                    <div className="text-[10px] font-mono opacity-80">{c.machine}</div>
                  </>
                ) : (
                  <>
                    <span className="text-2xl mb-1">{isHighlighted ? "✨" : "🎁"}</span>
                    <div className="text-[11px] font-bold opacity-80">Thẻ #{idx + 1}</div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* WINNER RESULT BANNER */}
      <div
        className={`w-full max-w-lg rounded-2xl px-5 py-3.5 text-center transition-all ${
          finished
            ? isLocalWinner
              ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 shadow-xl ring-4 ring-amber-300/60"
              : "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg"
            : "bg-slate-100 dark:bg-slate-800/80 text-slate-500"
        }`}
      >
        {finished ? (
          <div className="space-y-1">
            <div className="text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5">
              {isLocalWinner ? <Award className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              {isLocalWinner
                ? "🎉 CHÍNH LÀ EM! Xin mời em trả lời câu hỏi!"
                : "🎉 Xin chúc mừng bạn được chọn!"}
            </div>
            <div className="text-2xl font-black tracking-tight">{winner.name}</div>
            <div className="text-xs font-mono opacity-85">{winner.machine}</div>
          </div>
        ) : (
          <div className="text-xs font-bold animate-pulse">
            ✨ Đang quay chọn ngẫu nhiên... Cả lớp cùng hồi hộp theo dõi nhé!
          </div>
        )}
      </div>
    </div>
  );
};
