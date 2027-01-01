// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Bảng điểm & Tổng hợp đánh giá quá trình học tập (Xuất Excel SMAS/VnEdu)

import React, { useMemo } from "react";
import { Award, Download, Star, Trash2, X } from "lucide-react";
import {
  downloadCsvUtf8,
  normalizeMachineKey,
  type LabClassStore,
} from "../data/classStore";

interface Props {
  open: boolean;
  store: LabClassStore;
  onChangeStore: (next: LabClassStore) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const GradebookModal: React.FC<Props> = ({
  open,
  store,
  onChangeStore,
  onClose,
  onNotify,
}) => {
  const activeClass = useMemo(
    () => store.classes.find((c) => c.id === store.activeClassId) || store.classes[0],
    [store.classes, store.activeClassId]
  );

  const rows = useMemo(() => {
    if (!activeClass) return [];
    const entries = (store.gradeEntries || []).filter(
      (e) => e.className === activeClass.name
    );
    const classLogs = store.logs.filter((l) => l.className === activeClass.name);

    // Build student list from class roster + any machine that submitted grades
    const studentMap = new Map<
      string,
      {
        key: string;
        name: string;
        machine: string;
        shift: string;
        present: number;
        absent: number;
        examScores: number[];
        stars: number;
        works: number;
      }
    >();

    for (const s of activeClass.students) {
      const k = normalizeMachineKey(s.machineName) || s.id;
      studentMap.set(k, {
        key: k,
        name: s.name,
        machine: s.machineName,
        shift: s.shift,
        present: 0,
        absent: 0,
        examScores: [],
        stars: 0,
        works: 0,
      });
    }

    // Aggregate attendance logs
    for (const log of classLogs) {
      for (const rec of log.records) {
        const k = normalizeMachineKey(rec.machineName) || rec.studentId;
        const row = studentMap.get(k);
        if (row) {
          if (rec.status === "present") row.present += 1;
          else row.absent += 1;
        }
      }
    }

    // Aggregate exams, stars, work submissions
    for (const e of entries) {
      const k = normalizeMachineKey(e.machineName) || e.studentName;
      let row = studentMap.get(k);
      if (!row) {
        row = {
          key: k,
          name: e.studentName || e.machineName,
          machine: e.machineName,
          shift: store.activeShift,
          present: 0,
          absent: 0,
          examScores: [],
          stars: 0,
          works: 0,
        };
        studentMap.set(k, row);
      }
      if (e.kind === "exam") row.examScores.push(e.value);
      else if (e.kind === "star") row.stars += e.value;
      else if (e.kind === "work") row.works += 1;
    }

    return Array.from(studentMap.values());
  }, [activeClass, store.gradeEntries, store.logs, store.activeShift]);

  if (!open || !activeClass) return null;

  const handleExportCsv = () => {
    downloadCsvUtf8(
      `BangDiem_Lop_${activeClass.name}_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "STT",
        "Họ và tên",
        "Máy ngồi",
        "Ca / Nhóm",
        "Có mặt",
        "Vắng",
        "Điểm Thi LAN (TB)",
        "Sao khen thưởng",
        "Bài thực hành đã nộp",
        "Xếp loại gợi ý",
      ],
      rows.map((r, i) => {
        const avg =
          r.examScores.length > 0
            ? (r.examScores.reduce((a, b) => a + b, 0) / r.examScores.length).toFixed(1)
            : "";
        const numAvg = avg ? Number(avg) : null;
        const rating =
          numAvg !== null
            ? numAvg >= 8
              ? "Tốt"
              : numAvg >= 6.5
              ? "Khá"
              : numAvg >= 5
              ? "Đạt"
              : "Cần cố gắng"
            : r.stars > 0 || r.works > 0
            ? "Hoàn thành tốt"
            : "Đang theo dõi";
        return [
          String(i + 1),
          r.name,
          r.machine,
          r.shift,
          String(r.present),
          String(r.absent),
          avg,
          String(r.stars),
          String(r.works),
          rating,
        ];
      })
    );
    onNotify(`Đã xuất Bảng điểm tổng hợp Lớp ${activeClass.name} ra Excel CSV!`);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[84vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5" />
            <div>
              <h3 className="font-bold text-sm">
                Bảng điểm &amp; Tổng hợp đánh giá quá trình — Lớp {activeClass.name}
              </h3>
              <p className="text-[11px] text-emerald-100">
                Tự động tổng hợp Chuyên cần, Điểm Thi LAN, Sao khen thưởng (⭐) và Bài thực hành đã nộp
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-500">Chọn lớp xem:</span>
            <select
              value={store.activeClassId}
              onChange={(e) => onChangeStore({ ...store, activeClassId: e.target.value })}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
            >
              {store.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.name} ({c.students.length} HS)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            {(store.gradeEntries || []).length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Xóa dữ liệu điểm quá trình của lớp ${activeClass.name}?`)) {
                    onChangeStore({
                      ...store,
                      gradeEntries: (store.gradeEntries || []).filter(
                        (e) => e.className !== activeClass.name
                      ),
                    });
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:text-rose-600 text-xs font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Xóa điểm lớp này
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Xuất Excel (.csv cho SMAS / VnEdu)
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {rows.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Chưa có học sinh hoặc dữ liệu điểm nào cho lớp {activeClass.name}. Hãy nhập danh sách lớp hoặc tổ chức Thi LAN / Tặng sao / Thu bài!
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3 text-left w-10">STT</th>
                    <th className="py-2.5 px-3 text-left">Họ và tên</th>
                    <th className="py-2.5 px-3 text-left w-24">Máy</th>
                    <th className="py-2.5 px-3 text-center">Chuyên cần</th>
                    <th className="py-2.5 px-3 text-center">Điểm Thi LAN</th>
                    <th className="py-2.5 px-3 text-center">Sao ⭐</th>
                    <th className="py-2.5 px-3 text-center">Bài nộp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((r, i) => {
                    const avg =
                      r.examScores.length > 0
                        ? (
                            r.examScores.reduce((a, b) => a + b, 0) / r.examScores.length
                          ).toFixed(1)
                        : "—";
                    return (
                      <tr key={r.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 text-slate-400 font-mono">{i + 1}</td>
                        <td className="py-2 px-3 font-bold">{r.name}</td>
                        <td className="py-2 px-3 font-mono text-blue-600">{r.machine || "—"}</td>
                        <td className="py-2 px-3 text-center">
                          <span className="text-emerald-600 font-bold">{r.present}</span>
                          <span className="text-slate-400"> / {r.absent} vắng</span>
                        </td>
                        <td className="py-2 px-3 text-center font-extrabold text-blue-700 dark:text-cyan-400">
                          {avg}
                          {r.examScores.length > 1 && (
                            <span className="text-[10px] font-normal text-slate-400 ml-1">
                              ({r.examScores.length} bài)
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {r.stars > 0 ? (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                              <Star className="w-3 h-3 fill-amber-400" /> {r.stars}
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center font-bold text-purple-600">
                          {r.works}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
