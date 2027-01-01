// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Mở nhanh Phần mềm (Office, Trình duyệt, Paint, Notepad...) & Web có lưu mẫu

import React, { useEffect, useState } from "react";
import {
  AppWindow,
  Globe,
  Plus,
  Rocket,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";

export interface QuickLaunchItem {
  id: string;
  label: string;
  target: string;
  category: "Office" | "Trình duyệt & Web" | "Tiện ích & Lập trình" | "Tự thêm";
}

const STORAGE_KEY = "lht_quick_launch_v1";

export const DEFAULT_QUICK_LAUNCH_ITEMS: QuickLaunchItem[] = [
  // Bộ Microsoft Office
  { id: "ql_word", label: "Microsoft Word", target: "winword", category: "Office" },
  { id: "ql_excel", label: "Microsoft Excel", target: "excel", category: "Office" },
  { id: "ql_ppt", label: "Microsoft PowerPoint", target: "powerpnt", category: "Office" },
  { id: "ql_access", label: "Microsoft Access", target: "msaccess", category: "Office" },
  // Trình duyệt & Web học tập
  { id: "ql_chrome", label: "Google Chrome", target: "chrome", category: "Trình duyệt & Web" },
  { id: "ql_edge", label: "Microsoft Edge", target: "msedge", category: "Trình duyệt & Web" },
  { id: "ql_firefox", label: "Mozilla Firefox", target: "firefox", category: "Trình duyệt & Web" },
  { id: "ql_scratch", label: "Scratch Online", target: "https://scratch.mit.edu", category: "Trình duyệt & Web" },
  { id: "ql_olm", label: "OLM.vn", target: "https://olm.vn", category: "Trình duyệt & Web" },
  { id: "ql_typing", label: "Luyện gõ 10 ngón", target: "https://www.typingclub.com", category: "Trình duyệt & Web" },
  // Tiện ích Windows & Lập trình
  { id: "ql_paint", label: "Paint (Vẽ)", target: "mspaint", category: "Tiện ích & Lập trình" },
  { id: "ql_notepad", label: "Notepad", target: "notepad", category: "Tiện ích & Lập trình" },
  { id: "ql_wordpad", label: "WordPad", target: "write", category: "Tiện ích & Lập trình" },
  { id: "ql_calc", label: "Máy tính (Calculator)", target: "calc", category: "Tiện ích & Lập trình" },
  { id: "ql_snip", label: "Chụp màn hình (Snipping)", target: "snippingtool", category: "Tiện ích & Lập trình" },
  { id: "ql_explorer", label: "File Explorer", target: "explorer", category: "Tiện ích & Lập trình" },
  { id: "ql_vscode", label: "Visual Studio Code", target: "code", category: "Tiện ích & Lập trình" },
  { id: "ql_cmd", label: "Command Prompt (CMD)", target: "cmd", category: "Tiện ích & Lập trình" },
];

function loadQuickLaunchItems(): QuickLaunchItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QuickLaunchItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_QUICK_LAUNCH_ITEMS;
}

interface Props {
  open: boolean;
  targetCount: number;
  onClose: () => void;
  onLaunch: (target: string, label?: string) => Promise<void>;
}

const CATEGORIES: Array<"Tất cả" | QuickLaunchItem["category"]> = [
  "Tất cả",
  "Office",
  "Trình duyệt & Web",
  "Tiện ích & Lập trình",
  "Tự thêm",
];

export const QuickLaunchModal: React.FC<Props> = ({
  open,
  targetCount,
  onClose,
  onLaunch,
}) => {
  const [items, setItems] = useState<QuickLaunchItem[]>(() => loadQuickLaunchItems());
  const [activeCat, setActiveCat] = useState<"Tất cả" | QuickLaunchItem["category"]>("Tất cả");
  const [quickInput, setQuickInput] = useState("");

  // Add & Save new shortcut
  const [newLabel, setNewLabel] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [newCat, setNewCat] = useState<QuickLaunchItem["category"]>("Tự thêm");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  if (!open) return null;

  const filtered =
    activeCat === "Tất cả" ? items : items.filter((it) => it.category === activeCat);

  const handleAddItem = () => {
    const target = newTarget.trim();
    if (!target) return;
    const label = newLabel.trim() || target;
    setItems((prev) => [
      {
        id: `ql_${Date.now()}`,
        label,
        target,
        category: newCat,
      },
      ...prev,
    ]);
    setNewLabel("");
    setNewTarget("");
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-teal-500/10 text-teal-600 flex items-center justify-center">
              <Rocket className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Mở nhanh Phần mềm &amp; Trang web trên {targetCount} máy học sinh
              </h3>
              <p className="text-[11px] text-slate-500">
                Bấm trực tiếp vào phần mềm có sẵn để mở ngay, hoặc thêm phần mềm/link riêng để lưu dùng lâu dài.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Khôi phục danh sách phần mềm mở nhanh mặc định?")) {
                  setItems(DEFAULT_QUICK_LAUNCH_ITEMS);
                }
              }}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1"
              title="Khôi phục danh sách mẫu"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Mặc định
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Direct Run Bar */}
          <div className="flex gap-2">
            <input
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && quickInput.trim()) {
                  void onLaunch(quickInput.trim());
                }
              }}
              placeholder="Nhập nhanh URL hoặc lệnh/đường dẫn .exe (VD: https://azota.vn, winword, mspaint...)"
              className="flex-1 px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="button"
              disabled={!quickInput.trim()}
              onClick={() => void onLaunch(quickInput.trim())}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-xs font-bold whitespace-nowrap"
            >
              Mở ngay
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                  activeCat === cat
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Preset Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {filtered.map((item) => {
              const isUrl =
                item.target.startsWith("http://") || item.target.startsWith("https://");
              return (
                <div
                  key={item.id}
                  onClick={() => void onLaunch(item.target, item.label)}
                  className="group relative p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-teal-500 hover:bg-teal-50/60 dark:hover:bg-teal-950/30 cursor-pointer transition-all flex items-start justify-between gap-2"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        isUrl
                          ? "bg-blue-500/10 text-blue-600"
                          : "bg-teal-500/10 text-teal-600"
                      }`}
                    >
                      {isUrl ? (
                        <Globe className="w-4 h-4" />
                      ) : (
                        <AppWindow className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {item.label}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {item.target}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setItems((prev) => prev.filter((x) => x.id !== item.id));
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity"
                    title="Xóa khỏi danh sách"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer: Add & Save New Shortcut */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 space-y-2">
          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Thêm mới &amp; lưu phần mềm / trang web vào danh sách dùng cho các lần sau:
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Tên hiển thị (VD: Scratch 3, Azota...)"
              className="w-44 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <input
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddItem()}
              placeholder="Lệnh, đường dẫn .exe hoặc URL..."
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as QuickLaunchItem["category"])}
              className="px-2.5 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="Tự thêm">Tự thêm</option>
              <option value="Office">Office</option>
              <option value="Trình duyệt & Web">Trình duyệt &amp; Web</option>
              <option value="Tiện ích & Lập trình">Tiện ích &amp; Lập trình</option>
            </select>
            <button
              type="button"
              onClick={handleAddItem}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Lưu vào danh sách
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
