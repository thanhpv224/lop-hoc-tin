// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Bảng theo dõi Bảo trì & Sự cố thiết bị phòng máy

import React, { useState } from "react";
import {
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  downloadCsvUtf8,
  type LabClassStore,
  type MaintenanceTicket,
} from "../data/classStore";

interface Props {
  open: boolean;
  store: LabClassStore;
  onChangeStore: (next: LabClassStore) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const MaintenanceModal: React.FC<Props> = ({
  open,
  store,
  onChangeStore,
  onClose,
  onNotify,
}) => {
  const [filter, setFilter] = useState<"all" | "pending" | "resolved">("all");
  const [newMachine, setNewMachine] = useState("");
  const [newCategory, setNewCategory] = useState("Chuột bị liệt / khó bấm");
  const [newDetail, setNewDetail] = useState("");

  if (!open) return null;

  const tickets = store.maintenanceTickets || [];
  const pendingCount = tickets.filter((t) => t.status === "pending").length;
  const visible =
    filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  const handleAddManual = () => {
    if (!newMachine.trim()) return;
    const now = new Date();
    const item: MaintenanceTicket = {
      id: `mt_${Date.now()}`,
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5),
      machineName: newMachine.trim().toUpperCase(),
      studentName: "Giáo viên ghi nhận",
      category: newCategory,
      detail: newDetail.trim(),
      status: "pending",
    };
    onChangeStore({
      ...store,
      maintenanceTickets: [item, ...tickets],
    });
    setNewMachine("");
    setNewDetail("");
    onNotify(`Đã ghi nhận phiếu bảo trì cho ${item.machineName}`);
  };

  const toggleStatus = (id: string) => {
    onChangeStore({
      ...store,
      maintenanceTickets: tickets.map((t) =>
        t.id === id
          ? { ...t, status: t.status === "pending" ? "resolved" : "pending" }
          : t
      ),
    });
  };

  const handleExport = () => {
    downloadCsvUtf8(
      `So_Bao_Tri_Phong_May_${new Date().toISOString().slice(0, 10)}.csv`,
      ["Ngày", "Giờ", "Tên máy", "Người báo", "Loại sự cố", "Chi tiết", "Trạng thái"],
      tickets.map((t) => [
        t.date,
        t.time,
        t.machineName,
        t.studentName,
        t.category,
        t.detail,
        t.status === "resolved" ? "Đã sửa xong" : "Chờ sửa chữa",
      ])
    );
    onNotify(`Đã xuất ${tickets.length} phiếu bảo trì ra Excel CSV!`);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl h-[82vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-5 h-5" />
            <div>
              <h3 className="font-bold text-sm">
                Bảng theo dõi Bảo trì &amp; Sửa chữa Thiết bị Phòng máy
              </h3>
              <p className="text-[11px] text-amber-100">
                Tự động tổng hợp báo lỗi phần cứng từ học sinh • Đang chờ sửa:{" "}
                <strong>{pendingCount} máy</strong>
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={newMachine}
              onChange={(e) => setNewMachine(e.target.value)}
              placeholder="Tên máy (VD: MAY-05)"
              className="w-36 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              {[
                "Chuột bị liệt / khó bấm",
                "Bàn phím bị kẹt / hỏng phím",
                "Mất kết nối Internet / LAN",
                "Màn hình mờ / nhấp nháy",
                "Thiếu phần mềm thực hành",
                "Loa / Tai nghe hỏng",
                "Lỗi nguồn / Không khởi động được",
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              value={newDetail}
              onChange={(e) => setNewDetail(e.target.value)}
              placeholder="Ghi chú thêm..."
              className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <button
              type="button"
              onClick={handleAddManual}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Ghi lỗi mới
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              {[
                { id: "all", label: `Tất cả (${tickets.length})` },
                { id: "pending", label: `Chờ sửa (${pendingCount})` },
                { id: "resolved", label: `Đã sửa (${tickets.length - pendingCount})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id as "all" | "pending" | "resolved")}
                  className={`px-3 py-1 rounded-full font-bold text-[11px] ${
                    filter === f.id
                      ? "bg-amber-600 text-white"
                      : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={tickets.length === 0}
              onClick={handleExport}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> Xuất báo cáo Excel
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {visible.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">
              Phòng máy đang hoạt động tốt — chưa có sự cố nào trong mục này!
            </p>
          ) : (
            <div className="space-y-2">
              {visible.map((t) => (
                <div
                  key={t.id}
                  className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${
                    t.status === "resolved"
                      ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-900"
                      : "bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900"
                  }`}
                >
                  <div className="text-xs space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                        {t.machineName}
                      </span>
                      <span className="font-bold text-rose-600 dark:text-rose-400">
                        {t.category}
                      </span>
                      <span className="text-[10.5px] text-slate-400">
                        {t.date} {t.time} • {t.studentName}
                      </span>
                    </div>
                    {t.detail && <div className="text-slate-500">{t.detail}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleStatus(t.id)}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 ${
                        t.status === "resolved"
                          ? "bg-emerald-600 text-white"
                          : "bg-white dark:bg-slate-800 border border-amber-300 text-amber-700 hover:bg-emerald-600 hover:text-white"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.status === "resolved" ? "Đã sửa xong" : "Đánh dấu đã sửa"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeStore({
                          ...store,
                          maintenanceTickets: tickets.filter((x) => x.id !== t.id),
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
