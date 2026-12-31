// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Quản lý Chặn / Cho phép Trang web & Phần mềm

import React, { useEffect, useState } from "react";
import {
  AppWindow,
  CheckCircle2,
  Gamepad2,
  Globe,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
  X,
} from "lucide-react";

export interface PolicyItem {
  id: string;
  value: string;
  label: string;
  category: string;
  enabled: boolean;
}

export interface WebAppPolicyState {
  blockedWebs: PolicyItem[];
  allowedWebs: PolicyItem[];
  blockedApps: PolicyItem[];
  allowedApps: PolicyItem[];
}

const STORAGE_KEY = "lht_web_app_policy_v1";

export const DEFAULT_POLICY: WebAppPolicyState = {
  blockedWebs: [
    // Mạng xã hội & Giải trí
    { id: "bw1", value: "facebook.com", label: "Facebook", category: "Mạng xã hội", enabled: true },
    { id: "bw2", value: "tiktok.com", label: "TikTok", category: "Mạng xã hội", enabled: true },
    { id: "bw3", value: "youtube.com", label: "YouTube", category: "Giải trí", enabled: true },
    { id: "bw4", value: "instagram.com", label: "Instagram", category: "Mạng xã hội", enabled: true },
    { id: "bw5", value: "zalo.me", label: "Zalo Web", category: "Mạng xã hội", enabled: true },
    { id: "bw6", value: "threads.net", label: "Threads", category: "Mạng xã hội", enabled: true },
    // Trang web chơi game online
    { id: "bw7", value: "poki.com", label: "Poki Games", category: "Game online", enabled: true },
    { id: "bw8", value: "crazygames.com", label: "CrazyGames", category: "Game online", enabled: true },
    { id: "bw9", value: "gamevui.vn", label: "Game Vui", category: "Game online", enabled: true },
    { id: "bw10", value: "y8.com", label: "Y8 Games", category: "Game online", enabled: true },
    { id: "bw11", value: "friv.com", label: "Friv Games", category: "Game online", enabled: true },
    { id: "bw12", value: "game24h.vn", label: "Game 24h", category: "Game online", enabled: true },
    { id: "bw13", value: "trochoi.net", label: "Trò Chơi Net", category: "Game online", enabled: true },
    { id: "bw14", value: "roblox.com", label: "Roblox Web", category: "Game online", enabled: true },
    { id: "bw15", value: "krunker.io", label: "Krunker.io", category: "Game online", enabled: true },
    { id: "bw16", value: "slither.io", label: "Slither.io", category: "Game online", enabled: true },
    { id: "bw17", value: "agar.io", label: "Agar.io", category: "Game online", enabled: true },
    { id: "bw18", value: "bloxd.io", label: "Bloxd.io", category: "Game online", enabled: true },
    { id: "bw19", value: "1v1.lol", label: "1v1.LOL", category: "Game online", enabled: true },
  ],
  allowedWebs: [
    { id: "aw1", value: "olm.vn", label: "OLM.vn (Học trực tuyến)", category: "Học tập", enabled: true },
    { id: "aw2", value: "vio.edu.vn", label: "VioEdu", category: "Học tập", enabled: true },
    { id: "aw3", value: "ioe.vn", label: "IOE (Tiếng Anh)", category: "Học tập", enabled: true },
    { id: "aw4", value: "scratch.mit.edu", label: "Scratch Online", category: "Lập trình", enabled: true },
    { id: "aw5", value: "code.org", label: "Code.org", category: "Lập trình", enabled: true },
    { id: "aw6", value: "typingclub.com", label: "Luyện gõ 10 ngón", category: "Tin học", enabled: true },
    { id: "aw7", value: "azota.vn", label: "Azota (Làm bài tập)", category: "Học tập", enabled: true },
    { id: "aw8", value: "khanacademy.org", label: "Khan Academy", category: "Học tập", enabled: true },
    { id: "aw9", value: "google.com", label: "Google Tìm kiếm", category: "Tra cứu", enabled: true },
    { id: "aw10", value: "docs.google.com", label: "Google Docs / Drive", category: "Học tập", enabled: true },
    { id: "aw11", value: "translate.google.com", label: "Google Dịch", category: "Tra cứu", enabled: true },
    { id: "aw12", value: "wikipedia.org", label: "Wikipedia", category: "Tra cứu", enabled: true },
  ],
  blockedApps: [
    // Game PC & Giả lập
    { id: "ba1", value: "RobloxPlayerBeta.exe", label: "Roblox", category: "Game PC", enabled: true },
    { id: "ba2", value: "Minecraft.exe", label: "Minecraft Launcher", category: "Game PC", enabled: true },
    { id: "ba3", value: "LeagueClient.exe", label: "Liên Minh Huyền Thoại", category: "Game PC", enabled: true },
    { id: "ba4", value: "VALORANT-Win64-Shipping.exe", label: "Valorant", category: "Game PC", enabled: true },
    { id: "ba5", value: "steam.exe", label: "Steam", category: "Game PC", enabled: true },
    { id: "ba6", value: "Garena.exe", label: "Garena", category: "Game PC", enabled: true },
    { id: "ba7", value: "cs2.exe", label: "Counter-Strike 2", category: "Game PC", enabled: true },
    { id: "ba8", value: "HD-Player.exe", label: "Giả lập BlueStacks", category: "Giả lập Game", enabled: true },
    { id: "ba9", value: "dnplayer.exe", label: "Giả lập LDPlayer", category: "Giả lập Game", enabled: true },
    { id: "ba10", value: "Nox.exe", label: "Giả lập NoxPlayer", category: "Giả lập Game", enabled: true },
    // Chat & Giải trí
    { id: "ba11", value: "Zalo.exe", label: "Zalo PC", category: "Chat / Giải trí", enabled: true },
    { id: "ba12", value: "Discord.exe", label: "Discord", category: "Chat / Giải trí", enabled: true },
    { id: "ba13", value: "Telegram.exe", label: "Telegram", category: "Chat / Giải trí", enabled: true },
    { id: "ba14", value: "Spotify.exe", label: "Spotify", category: "Chat / Giải trí", enabled: true },
  ],
  allowedApps: [
    { id: "aa1", value: "WINWORD.EXE", label: "Microsoft Word", category: "Văn phòng", enabled: true },
    { id: "aa2", value: "EXCEL.EXE", label: "Microsoft Excel", category: "Văn phòng", enabled: true },
    { id: "aa3", value: "POWERPNT.EXE", label: "Microsoft PowerPoint", category: "Văn phòng", enabled: true },
    { id: "aa4", value: "mspaint.exe", label: "Paint (Vẽ)", category: "Tin học", enabled: true },
    { id: "aa5", value: "Scratch 3.exe", label: "Scratch 3", category: "Lập trình", enabled: true },
    { id: "aa6", value: "Code.exe", label: "Visual Studio Code", category: "Lập trình", enabled: true },
    { id: "aa7", value: "pythonw.exe", label: "Python IDLE", category: "Lập trình", enabled: true },
    { id: "aa8", value: "chrome.exe", label: "Google Chrome", category: "Trình duyệt", enabled: true },
    { id: "aa9", value: "msedge.exe", label: "Microsoft Edge", category: "Trình duyệt", enabled: true },
    { id: "aa10", value: "notepad.exe", label: "Notepad", category: "Tiện ích", enabled: true },
    { id: "aa11", value: "calc.exe", label: "Máy tính (Calculator)", category: "Tiện ích", enabled: true },
  ],
};

export function loadSavedPolicy(): WebAppPolicyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WebAppPolicyState>;
      if (
        Array.isArray(parsed.blockedWebs) &&
        Array.isArray(parsed.allowedWebs) &&
        Array.isArray(parsed.blockedApps) &&
        Array.isArray(parsed.allowedApps)
      ) {
        return parsed as WebAppPolicyState;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return DEFAULT_POLICY;
}

interface Props {
  open: boolean;
  targetCount: number;
  onClose: () => void;
  onApply: (payload: {
    enabled: boolean;
    blocked_domains: string[];
    allowed_domains: string[];
    blocked_apps: string[];
    allowed_apps: string[];
  }) => Promise<void>;
}

export const WebAppPolicyModal: React.FC<Props> = ({
  open,
  targetCount,
  onClose,
  onApply,
}) => {
  const [tab, setTab] = useState<"web" | "app">("web");
  const [policy, setPolicy] = useState<WebAppPolicyState>(() => loadSavedPolicy());
  const [newBlockedVal, setNewBlockedVal] = useState("");
  const [newBlockedLabel, setNewBlockedLabel] = useState("");
  const [newAllowedVal, setNewAllowedVal] = useState("");
  const [newAllowedLabel, setNewAllowedLabel] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(policy));
    } catch {
      // ignore
    }
  }, [policy]);

  if (!open) return null;

  const toggleItem = (key: keyof WebAppPolicyState, id: string) => {
    setPolicy((prev) => ({
      ...prev,
      [key]: prev[key].map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      ),
    }));
  };

  const removeItem = (key: keyof WebAppPolicyState, id: string) => {
    setPolicy((prev) => ({
      ...prev,
      [key]: prev[key].filter((item) => item.id !== id),
    }));
  };

  const toggleAll = (key: keyof WebAppPolicyState, enabled: boolean) => {
    setPolicy((prev) => ({
      ...prev,
      [key]: prev[key].map((item) => ({ ...item, enabled })),
    }));
  };

  const addItem = (key: keyof WebAppPolicyState, rawVal: string, rawLabel: string) => {
    const val = rawVal.trim();
    if (!val) return;
    const isApp = key === "blockedApps" || key === "allowedApps";
    const normalized = isApp
      ? val.toLowerCase().endsWith(".exe")
        ? val
        : `${val}.exe`
      : val.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split("/")[0];

    const label = rawLabel.trim() || normalized;
    const category =
      key === "blockedWebs"
        ? "Tự thêm"
        : key === "allowedWebs"
        ? "Cho phép"
        : key === "blockedApps"
        ? "Tự thêm"
        : "Cho phép";

    setPolicy((prev) => ({
      ...prev,
      [key]: [
        {
          id: `${key}_${Date.now()}`,
          value: normalized,
          label,
          category,
          enabled: true,
        },
        ...prev[key],
      ],
    }));
  };

  const activeBlockedWebs = policy.blockedWebs.filter((x) => x.enabled);
  const activeAllowedWebs = policy.allowedWebs.filter((x) => x.enabled);
  const activeBlockedApps = policy.blockedApps.filter((x) => x.enabled);
  const activeAllowedApps = policy.allowedApps.filter((x) => x.enabled);

  const handleApply = async (enabled: boolean) => {
    setBusy(true);
    try {
      await onApply({
        enabled,
        blocked_domains: activeBlockedWebs.map((x) => x.value),
        allowed_domains: activeAllowedWebs.map((x) => x.value),
        blocked_apps: activeBlockedApps.map((x) => x.value),
        allowed_apps: activeAllowedApps.map((x) => x.value),
      });
    } finally {
      setBusy(false);
    }
  };

  const blockedKey: keyof WebAppPolicyState = tab === "web" ? "blockedWebs" : "blockedApps";
  const allowedKey: keyof WebAppPolicyState = tab === "web" ? "allowedWebs" : "allowedApps";

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Quản lý Chặn / Cho phép Trang web & Phần mềm (Game)
              </h3>
              <p className="text-[11px] text-slate-500">
                Đang chọn chặn: <strong>{activeBlockedWebs.length} trang web</strong>,{" "}
                <strong>{activeBlockedApps.length} phần mềm/game</strong> • Bảo vệ cho phép:{" "}
                <strong>{activeAllowedWebs.length} web</strong>,{" "}
                <strong>{activeAllowedApps.length} phần mềm</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Khôi phục toàn bộ danh sách mẫu mặc định?")) {
                  setPolicy(DEFAULT_POLICY);
                }
              }}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1"
              title="Khôi phục danh sách mẫu"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Khôi phục mẫu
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

        {/* Mode Tabs */}
        <div className="px-5 pt-3 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab("web")}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 transition-all ${
              tab === "web"
                ? "border-blue-600 text-blue-700 dark:text-cyan-400 bg-blue-50/50 dark:bg-slate-800/60"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Globe className="w-4 h-4" /> Trang web bị chặn & Được dùng (
            {activeBlockedWebs.length}/{activeAllowedWebs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("app")}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 transition-all ${
              tab === "app"
                ? "border-blue-600 text-blue-700 dark:text-cyan-400 bg-blue-50/50 dark:bg-slate-800/60"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <AppWindow className="w-4 h-4" /> Phần mềm & Game bị chặn / Được dùng (
            {activeBlockedApps.length}/{activeAllowedApps.length})
          </button>
        </div>

        {/* Two-column lists: Blocked vs Allowed */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* LEFT: BLOCKED LIST */}
          <div className="rounded-2xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/10 flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200/70 dark:border-rose-900/50 flex items-center justify-between">
              <span className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                {tab === "web" ? <Gamepad2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                {tab === "web" ? "Danh sách Trang web BỊ CHẶN" : "Danh sách Phần mềm & Game BỊ CHẶN"}
              </span>
              <div className="flex items-center gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => toggleAll(blockedKey, true)}
                  className="text-rose-700 dark:text-rose-300 hover:underline font-semibold"
                >
                  Chọn hết
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => toggleAll(blockedKey, false)}
                  className="text-slate-500 hover:underline font-semibold"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {/* Add new blocked */}
            <div className="p-2.5 border-b border-rose-200/60 dark:border-rose-900/40 flex gap-1.5">
              <input
                value={newBlockedVal}
                onChange={(e) => setNewBlockedVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    addItem(blockedKey, newBlockedVal, newBlockedLabel);
                    setNewBlockedVal("");
                    setNewBlockedLabel("");
                  }
                }}
                placeholder={tab === "web" ? "VD: tiktok.com, poki.com..." : "VD: RobloxPlayerBeta.exe..."}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                value={newBlockedLabel}
                onChange={(e) => setNewBlockedLabel(e.target.value)}
                placeholder="Tên gợi nhớ"
                className="w-28 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={() => {
                  addItem(blockedKey, newBlockedVal, newBlockedLabel);
                  setNewBlockedVal("");
                  setNewBlockedLabel("");
                }}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 max-h-72 overflow-y-auto divide-y divide-rose-100 dark:divide-rose-950/40 px-2">
              {policy[blockedKey].map((item) => (
                <label
                  key={item.id}
                  className="py-2 px-1.5 flex items-center justify-between gap-2 hover:bg-white/70 dark:hover:bg-slate-800/40 rounded-lg cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={() => toggleItem(blockedKey, item.id)}
                      className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {item.label}
                      </div>
                      <div className="text-[10.5px] font-mono text-slate-500 truncate">
                        {item.value}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-100/80 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">
                      {item.category}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        removeItem(blockedKey, item.id);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Xóa khỏi danh sách"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* RIGHT: ALLOWED LIST */}
          <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/10 flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {tab === "web"
                  ? "Danh sách Trang web ĐƯỢC PHÉP dùng"
                  : "Danh sách Phần mềm ĐƯỢC PHÉP dùng"}
              </span>
              <div className="flex items-center gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => toggleAll(allowedKey, true)}
                  className="text-emerald-700 dark:text-emerald-300 hover:underline font-semibold"
                >
                  Chọn hết
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => toggleAll(allowedKey, false)}
                  className="text-slate-500 hover:underline font-semibold"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {/* Add new allowed */}
            <div className="p-2.5 border-b border-emerald-200/60 dark:border-emerald-900/40 flex gap-1.5">
              <input
                value={newAllowedVal}
                onChange={(e) => setNewAllowedVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    addItem(allowedKey, newAllowedVal, newAllowedLabel);
                    setNewAllowedVal("");
                    setNewAllowedLabel("");
                  }
                }}
                placeholder={tab === "web" ? "VD: olm.vn, scratch.mit.edu..." : "VD: WINWORD.EXE, Code.exe..."}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                value={newAllowedLabel}
                onChange={(e) => setNewAllowedLabel(e.target.value)}
                placeholder="Tên gợi nhớ"
                className="w-28 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={() => {
                  addItem(allowedKey, newAllowedVal, newAllowedLabel);
                  setNewAllowedVal("");
                  setNewAllowedLabel("");
                }}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 max-h-72 overflow-y-auto divide-y divide-emerald-100 dark:divide-emerald-950/40 px-2">
              {policy[allowedKey].map((item) => (
                <label
                  key={item.id}
                  className="py-2 px-1.5 flex items-center justify-between gap-2 hover:bg-white/70 dark:hover:bg-slate-800/40 rounded-lg cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={() => toggleItem(allowedKey, item.id)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {item.label}
                      </div>
                      <div className="text-[10.5px] font-mono text-slate-500 truncate">
                        {item.value}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                      {item.category}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        removeItem(allowedKey, item.id);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Xóa khỏi danh sách"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-slate-500 max-w-md">
            <strong>Nguyên tắc ưu tiên:</strong> Các trang web & phần mềm trong danh sách{" "}
            <span className="text-emerald-600 font-bold">Được phép dùng</span> luôn được bảo vệ,
            không bao giờ bị chặn nhầm.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleApply(false)}
              className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5"
            >
              <ShieldOff className="w-4 h-4" /> Gỡ tất cả chặn ({targetCount} máy)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleApply(true)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" /> Áp dụng chặn tới {targetCount} máy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
