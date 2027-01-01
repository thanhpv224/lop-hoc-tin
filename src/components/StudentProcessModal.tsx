// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Remote Student Running Applications & Process Manager

import React, { useEffect, useMemo, useState } from "react";
import {
  AppWindow,
  RefreshCw,
  Search,
  Square,
  X,
} from "lucide-react";
import { listenEvent, sendClassroomCommand } from "../lib/tauri";
import type { StudentInfo } from "../types";

export interface RunningAppInfo {
  pid: number;
  name: string;
  title: string;
  mem_mb: number;
  has_window: boolean;
}

interface Props {
  student: StudentInfo | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const StudentProcessModal: React.FC<Props> = ({
  student,
  onClose,
  onNotify,
}) => {
  const [processes, setProcesses] = useState<RunningAppInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [onlyWindowed, setOnlyWindowed] = useState(true);
  const [query, setQuery] = useState("");

  const fetchList = async (st: StudentInfo) => {
    setLoading(true);
    await sendClassroomCommand([st.id], "list_processes", {});
    window.setTimeout(() => setLoading(false), 3500);
  };

  useEffect(() => {
    if (!student) return;
    setProcesses([]);
    let unsub: (() => void) | undefined;

    (async () => {
      unsub = await listenEvent<{
        client_id: string;
        machine_name: string;
        processes: RunningAppInfo[];
      }>("student-process-list", (ev) => {
        if (ev.client_id === student.id || ev.machine_name === student.machine_name) {
          setProcesses(Array.isArray(ev.processes) ? ev.processes : []);
          setLoading(false);
        }
      });
      await fetchList(student);
    })();

    return () => unsub?.();
  }, [student?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return processes.filter((p) => {
      if (onlyWindowed && !p.has_window) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        String(p.pid).includes(q)
      );
    });
  }, [processes, onlyWindowed, query]);

  if (!student) return null;

  const handleKill = async (proc: RunningAppInfo) => {
    await sendClassroomCommand([student.id], "kill_process", {
      pid: proc.pid,
      name: proc.name,
    });
    onNotify(`Đã gửi lệnh tắt "${proc.title || proc.name}" trên ${student.machine_name}`);
    setLoading(true);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl h-[82vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-700 to-blue-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AppWindow className="w-5 h-5" />
            <div>
              <h3 className="font-bold text-sm">
                Ứng dụng đang chạy trên {student.machine_name}
                {student.student_name ? ` (${student.student_name})` : ""}
              </h3>
              <p className="text-[11px] text-blue-100">
                Xem và tắt từ xa các ứng dụng, trò chơi hoặc tiến trình đang mở trên máy học sinh
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm ứng dụng (VD: Chrome, Word, Game...)"
                className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyWindowed}
                onChange={(e) => setOnlyWindowed(e.target.checked)}
                className="rounded text-indigo-600"
              />
              Chỉ hiện ứng dụng đang mở cửa sổ
            </label>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void fetchList(student)}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Đang tải..." : "Làm mới"}
          </button>
        </div>

        {/* Process Table */}
        <div className="flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-400">
              {loading
                ? "Đang lấy danh sách ứng dụng từ máy học sinh..."
                : "Không có ứng dụng nào khớp bộ lọc (bỏ chọn 'Chỉ hiện ứng dụng đang mở cửa sổ' để xem toàn bộ tiến trình nền)."}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 sticky top-0">
                  <tr>
                    <th className="py-2 px-3 text-left">Tiêu đề cửa sổ / Ứng dụng</th>
                    <th className="py-2 px-3 text-left w-36">Tiến trình (.exe)</th>
                    <th className="py-2 px-3 text-right w-20">RAM</th>
                    <th className="py-2 px-3 text-center w-28">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((p) => (
                    <tr key={`${p.pid}_${p.name}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-3 font-semibold text-slate-800 dark:text-slate-100">
                        <div className="truncate max-w-[300px]" title={p.title || p.name}>
                          {p.title || <span className="text-slate-400 font-normal">(Chạy nền)</span>}
                        </div>
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-blue-600 dark:text-cyan-400">
                        {p.name} <span className="text-slate-400">#{p.pid}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-500">
                        {p.mem_mb.toFixed(0)} MB
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => void handleKill(p)}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-600 text-rose-700 dark:text-rose-300 hover:text-white border border-rose-200 dark:border-rose-800 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                        >
                          <Square className="w-3 h-3 fill-current" /> Tắt ngay
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
