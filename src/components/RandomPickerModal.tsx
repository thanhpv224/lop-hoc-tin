// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Random Student Picker Modal

import React, { useEffect, useRef, useState } from "react";
import { Dices, RotateCcw, Sparkles, X } from "lucide-react";
import type { StudentInfo } from "../types";

interface RandomPickerModalProps {
  students: StudentInfo[];
  onClose: () => void;
}

export const RandomPickerModal: React.FC<RandomPickerModalProps> = ({
  students,
  onClose,
}) => {
  const pool = students.filter((s) => s.online);
  const [spinning, setSpinning] = useState(false);
  const [current, setCurrent] = useState<StudentInfo | null>(null);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const remaining = pool.filter((s) => !pickedIds.includes(s.id));

  const spin = () => {
    const source = remaining.length > 0 ? remaining : pool;
    if (source.length === 0 || spinning) return;

    setSpinning(true);
    let step = 0;
    const totalSteps = 22;

    const tick = () => {
      const rand = source[Math.floor(Math.random() * source.length)];
      setCurrent(rand);
      step++;
      if (step < totalSteps) {
        const delay = 55 + step * 12;
        timerRef.current = window.setTimeout(tick, delay);
      } else {
        setSpinning(false);
        setPickedIds((prev) => (prev.includes(rand.id) ? prev : [...prev, rand.id]));
      }
    };
    tick();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-sm">
            <Dices className="w-5 h-5" /> Gọi ngẫu nhiên học sinh
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 text-center space-y-5">
          <div className="text-xs text-slate-500">
            Trực tuyến: <strong>{pool.length}</strong> máy • Chưa gọi:{" "}
            <strong>{remaining.length}</strong> máy
          </div>

          <div className="py-8 px-4 rounded-3xl bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-800 dark:to-slate-800/70 border-2 border-dashed border-blue-200 dark:border-slate-700 min-h-[140px] flex flex-col items-center justify-center">
            {current ? (
              <>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  {spinning ? "Đang quay chọn..." : "Xin chúc mừng!"}
                </div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                  {current.student_name || current.machine_name}
                </div>
                <div className="text-xs font-mono text-slate-500 mt-1">
                  {current.machine_name} • {current.ip}
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-400">
                Bấm nút bên dưới để chọn ngẫu nhiên 1 bạn trả lời!
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={spinning || pool.length === 0}
              onClick={spin}
              className="flex-1 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
            >
              <Dices className="w-4 h-4" />
              {spinning ? "Đang quay..." : "Quay chọn ngay"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPickedIds([]);
                setCurrent(null);
              }}
              title="Đặt lại danh sách đã gọi"
              className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
