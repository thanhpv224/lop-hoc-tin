// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Synchronized Multi-Style Animated Random Student Picker Modal

import React, { useState } from "react";
import { Dices, MonitorPlay, RotateCcw, X } from "lucide-react";
import {
  PickerStage,
  type PickerCandidate,
  type PickerPayload,
  type PickerStyle,
} from "./PickerStage";
import type { StudentInfo } from "../types";

interface RandomPickerModalProps {
  students: StudentInfo[];
  onSyncStart: (payload: PickerPayload) => Promise<void>;
  onSyncStop: () => Promise<void>;
  onClose: () => void;
}

const STYLE_OPTIONS: Array<{ id: PickerStyle; icon: string; label: string }> = [
  { id: "wheel", icon: "🎡", label: "Vòng quay may mắn" },
  { id: "race", icon: "🚀", label: "Đua tên lửa" },
  { id: "slot", icon: "🎰", label: "Máy quay số" },
  { id: "cards", icon: "🎁", label: "Lật thẻ bí ẩn" },
];

export const RandomPickerModal: React.FC<RandomPickerModalProps> = ({
  students,
  onSyncStart,
  onSyncStop,
  onClose,
}) => {
  const pool = students.filter((s) => s.online);
  const [style, setStyle] = useState<PickerStyle>("wheel");
  const [syncToStudents, setSyncToStudents] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [activePayload, setActivePayload] = useState<PickerPayload | null>(null);

  const remaining = pool.filter((s) => !pickedIds.includes(s.id));

  const handleClose = () => {
    if (syncToStudents && activePayload) {
      void onSyncStop();
    }
    onClose();
  };

  const spin = async () => {
    const source = remaining.length > 0 ? remaining : pool;
    if (source.length === 0 || spinning) return;

    const candidates: PickerCandidate[] = source.map((s) => ({
      id: s.id,
      name: s.student_name || s.machine_name,
      machine: s.machine_name,
    }));
    const winnerIndex = Math.floor(Math.random() * candidates.length);
    const payload: PickerPayload = {
      style,
      candidates,
      winnerIndex,
      durationMs: 4200,
      seed: Math.floor(Math.random() * 1_000_000) + 1,
    };

    setSpinning(true);
    setActivePayload(payload);
    if (syncToStudents) {
      await onSyncStart(payload);
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-sm">
            <Dices className="w-5 h-5" /> Gọi ngẫu nhiên học sinh (Hoạt họa đồng bộ)
          </div>
          <button type="button" onClick={handleClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Style Selector + Sync Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={spinning}
                  onClick={() => setStyle(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all disabled:opacity-50 ${
                    style === opt.id
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{opt.icon}</span> {opt.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={syncToStudents}
                onChange={(e) => setSyncToStudents(e.target.checked)}
                className="rounded text-emerald-600"
              />
              <MonitorPlay className="w-3.5 h-3.5 text-blue-600" /> Đồng bộ lên màn hình HS
            </label>
          </div>

          <div className="text-center text-xs text-slate-500">
            Đang trực tuyến: <strong>{pool.length}</strong> máy • Chưa gọi trong lượt này:{" "}
            <strong>{remaining.length}</strong> máy
          </div>

          {/* Animated Stage */}
          <div className="min-h-[300px] rounded-3xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-center">
            {activePayload ? (
              <PickerStage
                payload={activePayload}
                onFinished={() => {
                  setSpinning(false);
                  const win = activePayload.candidates[activePayload.winnerIndex];
                  if (win) {
                    setPickedIds((prev) => (prev.includes(win.id) ? prev : [...prev, win.id]));
                  }
                }}
              />
            ) : (
              <div className="text-center text-xs text-slate-400 space-y-2 py-12">
                <div className="text-4xl">
                  {STYLE_OPTIONS.find((s) => s.id === style)?.icon}
                </div>
                <p>
                  Chọn kiểu hoạt họa yêu thích rồi bấm <strong>Quay chọn ngay</strong>!
                </p>
                <p className="text-[11px]">
                  Toàn bộ máy học sinh sẽ cùng hiển thị hoạt họa trực tiếp theo thời gian thực.
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={spinning || pool.length === 0}
              onClick={() => void spin()}
              className="flex-1 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
            >
              <Dices className="w-4 h-4" />
              {spinning ? "Đang quay hoạt họa..." : "Quay chọn ngay"}
            </button>
            {activePayload && syncToStudents && (
              <button
                type="button"
                onClick={() => {
                  void onSyncStop();
                  setActivePayload(null);
                  setSpinning(false);
                }}
                className="px-3.5 py-3 rounded-2xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold"
              >
                Tắt màn hình HS
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setPickedIds([]);
                setActivePayload(null);
                setSpinning(false);
                if (syncToStudents) void onSyncStop();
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
