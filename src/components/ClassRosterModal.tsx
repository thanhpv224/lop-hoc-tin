// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Class Roster & Lab Seat Map Modal

import React, { useState } from "react";
import { LayoutGrid, Plus, Trash2, Users, X } from "lucide-react";
import type { StudentInfo } from "../types";

interface ClassRosterModalProps {
  mode: "classes" | "seatmap";
  classes: string[];
  activeClass: string;
  students: StudentInfo[];
  onSelectClass: (cls: string) => void;
  onAddClass: (cls: string) => void;
  onDeleteClass: (cls: string) => void;
  onClose: () => void;
}

export const ClassRosterModal: React.FC<ClassRosterModalProps> = ({
  mode,
  classes,
  activeClass,
  students,
  onSelectClass,
  onAddClass,
  onDeleteClass,
  onClose,
}) => {
  const [newClass, setNewClass] = useState("");
  const [cols, setCols] = useState(4);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[82vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 bg-gradient-to-r from-pink-600 to-rose-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-sm">
            {mode === "classes" ? <Users className="w-5 h-5" /> : <LayoutGrid className="w-5 h-5" />}
            {mode === "classes"
              ? "Quản lý danh sách lớp học"
              : `Sơ đồ phòng máy — Lớp ${activeClass}`}
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {mode === "classes" ? (
            <>
              <div className="flex gap-2">
                <input
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newClass.trim()) {
                      onAddClass(newClass.trim());
                      setNewClass("");
                    }
                  }}
                  placeholder="Nhập tên lớp mới (VD: 6A3, 10A2, Tin học 8...)"
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-pink-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newClass.trim()) return;
                    onAddClass(newClass.trim());
                    setNewClass("");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Thêm lớp
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {classes.map((cls) => (
                  <div
                    key={cls}
                    onClick={() => onSelectClass(cls)}
                    className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                      activeClass === cls
                        ? "border-pink-500 bg-pink-50 dark:bg-pink-950/40 ring-2 ring-pink-500/20"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm">Lớp {cls}</div>
                      <div className="text-[11px] text-slate-500">
                        {activeClass === cls ? "Đang chọn dạy" : "Bấm để chuyển lớp"}
                      </div>
                    </div>
                    {classes.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteClass(cls);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-500">
                  Bố trí trực quan vị trí các máy trong phòng Tin học ({students.length} máy)
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span>Số cột:</span>
                  {[3, 4, 5, 6].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCols(c)}
                      className={`px-2.5 py-1 rounded-lg font-bold ${
                        cols === c
                          ? "bg-pink-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-blue-600 text-white text-center text-xs font-bold tracking-wide">
                🖥️ BÀN GIÁO VIÊN — BẢNG / MÁY CHIẾU
              </div>

              <div
                className="grid gap-3"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              >
                {students.map((s) => (
                  <div
                    key={s.id}
                    className={`p-3 rounded-2xl border text-center space-y-1 ${
                      s.online
                        ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                        : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-60"
                    }`}
                  >
                    <div className="text-xs font-extrabold">{s.machine_name}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {s.student_name || "Chưa gán tên"}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">{s.ip}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
