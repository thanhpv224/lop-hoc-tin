// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

import React, { useEffect, useMemo, useState } from "react";
import {
  Cast,
  CheckSquare,
  CloudDownload,
  Download,
  FolderUp,
  Globe,
  Info,
  Lock,
  MessageSquare,
  Monitor,
  Moon,
  Power,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Unlock,
  Upload,
  Wifi,
  WifiOff,
  X,
  Laptop,
} from "lucide-react";
import { Logo } from "./components/Logo";
import { StudentCard } from "./components/StudentCard";
import { StudentMode } from "./components/StudentMode";
import {
  checkAndInstallOnlineUpdate,
  collectWork,
  getStudents,
  getSystemInfo,
  listenEvent,
  loadAppConfig,
  openLanFirewall,
  pickAndDistributeFile,
  pickAndInstallLocalUpdate,
  pickAndPushLanUpdate,
  saveAppConfig,
  sendClassroomCommand,
  startTeacherServer,
  stopTeacherServer,
  toggleBroadcast,
} from "./lib/tauri";
import type {
  AppRole,
  CardSize,
  CollectedWorkItem,
  NavTab,
  StudentInfo,
  SystemInfo,
} from "./types";

const DEMO_NAMES = [
  "Nguyễn Minh Anh",
  "Trần Quốc Bảo",
  "Lê Hoàng Châu",
  "Phạm Gia Huy",
  "Võ Ngọc Khánh",
  "Đặng Hải Lâm",
  "Bùi Thảo My",
  "Đỗ Nhật Nam",
  "Hoàng Phương Nhi",
  "Ngô Đức Phát",
  "Vũ Khánh Quỳnh",
  "Phan Thành Trung",
];

function createDemoStudents(): StudentInfo[] {
  return DEMO_NAMES.map((name, idx) => ({
    id: `MAY-${String(idx + 1).padStart(2, "0")}@192.168.1.${101 + idx}`,
    machine_name: `MAY-${String(idx + 1).padStart(2, "0")}`,
    student_name: name,
    ip: `192.168.1.${101 + idx}`,
    online: idx !== 10,
    locked: false,
    internet_blocked: false,
    muted: false,
    hand_raised: idx === 2,
    broadcasting: false,
    thumbnail_b64: null,
    last_seen: "14:35:00",
  }));
}

export function App() {
  const [role, setRole] = useState<AppRole>("teacher");
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState<NavTab>("monitor");
  const [cardSize, setCardSize] = useState<CardSize>("md");
  const [search, setSearch] = useState("");
  const [demoMode, setDemoMode] = useState(true);

  const [sysInfo, setSysInfo] = useState<SystemInfo>({
    app_name: "Lớp Học Tin",
    version: "1.0.0",
    author: "thanhpv",
    local_ip: "192.168.1.10",
    hostname: "GV-PHONGMAY",
    default_port: 5600,
    server_running: false,
    broadcasting: false,
  });

  const [passphrase, setPassphrase] = useState("LopHocTin@2026");
  const [adminPassword, setAdminPassword] = useState("LopHocTin@2026");
  const [teacherName, setTeacherName] = useState("Phòng Tin Học 01");
  const [machineName, setMachineName] = useState("MAY-01");
  const [studentName, setStudentName] = useState("");
  const [savedTeacherIp, setSavedTeacherIp] = useState("");
  const [port, setPort] = useState(5600);
  const [broadcastFps, setBroadcastFps] = useState(15);
  const [broadcastWidth, setBroadcastWidth] = useState(1280);

  const [realStudents, setRealStudents] = useState<StudentInfo[]>([]);
  const [demoStudents, setDemoStudents] = useState<StudentInfo[]>(createDemoStudents);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [zoomStudent, setZoomStudent] = useState<StudentInfo | null>(null);

  const [collectFolder, setCollectFolder] = useState("BaiTap");
  const [collectedList, setCollectedList] = useState<CollectedWorkItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  // Quick modals
  const [msgModalOpen, setMsgModalOpen] = useState(false);
  const [msgText, setMsgText] = useState("");
  const [urlModalOpen, setUrlModalOpen] = useState(false);
  const [urlText, setUrlText] = useState("https://scratch.mit.edu");

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast((cur) => (cur === text ? null : cur)), 3500);
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    let unsubStudents: (() => void) | undefined;
    let unsubCollect: (() => void) | undefined;

    (async () => {
      const [info, cfg] = await Promise.all([getSystemInfo(), loadAppConfig()]);
      setSysInfo(info);
      setRole(cfg.role === "student" ? "student" : "teacher");
      setTeacherName(cfg.teacher_name);
      setPort(cfg.port);
      setPassphrase(cfg.passphrase);
      setAdminPassword(cfg.admin_password || cfg.passphrase);
      setMachineName(cfg.machine_name || info.hostname);
      setStudentName(cfg.student_name || "");
      setSavedTeacherIp(cfg.teacher_ip || "");
      setBroadcastFps(cfg.broadcast_fps);
      setBroadcastWidth(cfg.broadcast_width);

      // Auto-start LAN server only when starting in Teacher mode
      if (cfg.role !== "student") {
        try {
          await startTeacherServer(cfg.port, cfg.passphrase, cfg.teacher_name);
          setSysInfo((prev) => ({ ...prev, server_running: true }));
        } catch (err) {
          showToast(String(err));
        }
      }

      unsubStudents = await listenEvent("students-changed", async () => {
        const list = await getStudents();
        setRealStudents(list);
        if (list.length > 0) setDemoMode(false);
      });

      unsubCollect = await listenEvent<{ machine_name: string; files: number; dest: string }>(
        "work-collected",
        (item) => {
          const time = new Date().toLocaleTimeString("vi-VN");
          setCollectedList((prev) => [{ ...item, time }, ...prev]);
          showToast(`Đã thu ${item.files} tệp từ ${item.machine_name}`);
        }
      );
    })();

    return () => {
      unsubStudents?.();
      unsubCollect?.();
    };
  }, []);

  const students = demoMode ? demoStudents : realStudents;

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.machine_name.toLowerCase().includes(q) ||
        s.student_name.toLowerCase().includes(q) ||
        s.ip.includes(q)
    );
  }, [students, search]);

  const targetIds = useMemo(
    () => (selectedIds.length > 0 ? selectedIds : students.filter((s) => s.online).map((s) => s.id)),
    [selectedIds, students]
  );

  const onlineCount = students.filter((s) => s.online).length;
  const handCount = students.filter((s) => s.hand_raised).length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredStudents.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStudents.map((s) => s.id));
    }
  };

  const applyDemoMutation = (updater: (s: StudentInfo) => StudentInfo) => {
    setDemoStudents((prev) =>
      prev.map((s) => (targetIds.includes(s.id) ? updater(s) : s))
    );
  };

  const handleLock = async (on: boolean) => {
    if (demoMode) {
      applyDemoMutation((s) => ({ ...s, locked: on }));
    } else {
      await sendClassroomCommand(targetIds, "lock", { on });
      setRealStudents(await getStudents());
    }
    showToast(`${on ? "Đã khóa" : "Đã mở khóa"} ${targetIds.length} máy học sinh`);
  };

  const handleInternet = async (block: boolean) => {
    if (demoMode) {
      applyDemoMutation((s) => ({ ...s, internet_blocked: block }));
    } else {
      await sendClassroomCommand(targetIds, "internet", { block });
      setRealStudents(await getStudents());
    }
    showToast(`${block ? "Đã chặn" : "Đã mở"} Internet cho ${targetIds.length} máy`);
  };

  const handleBroadcast = async () => {
    const next = !sysInfo.broadcasting;
    const active = await toggleBroadcast(targetIds, next, broadcastFps, broadcastWidth);
    setSysInfo((prev) => ({ ...prev, broadcasting: active }));
    if (demoMode) {
      applyDemoMutation((s) => ({ ...s, broadcasting: active }));
    }
    showToast(
      active
        ? `Đang trình chiếu màn hình giáo viên (${broadcastFps} FPS) tới ${targetIds.length} máy`
        : "Đã dừng trình chiếu"
    );
  };

  const handleSendMessage = async () => {
    if (!msgText.trim()) return;
    if (!demoMode) {
      await sendClassroomCommand(targetIds, "message", { text: msgText.trim() });
    }
    showToast(`Đã gửi tin nhắn tới ${targetIds.length} máy`);
    setMsgText("");
    setMsgModalOpen(false);
  };

  const handleOpenUrl = async () => {
    if (!urlText.trim()) return;
    if (!demoMode) {
      await sendClassroomCommand(targetIds, "open", { target: urlText.trim() });
    }
    showToast(`Đã gửi lệnh mở "${urlText.trim()}" trên ${targetIds.length} máy`);
    setUrlModalOpen(false);
  };

  const handleDistributeFile = async () => {
    const res = await pickAndDistributeFile(targetIds);
    if (res) {
      showToast(`Đã gửi tệp tới ${res.sent} máy (Desktop\\TaiLieu_LopHocTin)`);
    }
  };

  const handleCollectWork = async () => {
    if (demoMode) {
      const time = new Date().toLocaleTimeString("vi-VN");
      const mockItems: CollectedWorkItem[] = targetIds.slice(0, 4).map((id) => ({
        machine_name: id.split("@")[0],
        files: Math.floor(Math.random() * 3) + 1,
        dest: `Desktop\\LopHocTin_ThuBai\\${collectFolder}\\${id.split("@")[0]}`,
        time,
      }));
      setCollectedList((prev) => [...mockItems, ...prev]);
      showToast(`Đã gửi yêu cầu thu thư mục "${collectFolder}" từ ${targetIds.length} máy`);
      return;
    }
    const sent = await collectWork(targetIds, collectFolder);
    showToast(`Đang thu thư mục "${collectFolder}" từ ${sent} máy...`);
  };

  const handlePower = async (restart: boolean) => {
    const label = restart ? "khởi động lại" : "tắt máy";
    if (!window.confirm(`Xác nhận ${label} ${targetIds.length} máy học sinh đã chọn?`)) return;
    if (!demoMode) {
      await sendClassroomCommand(targetIds, restart ? "restart" : "shutdown", {});
    }
    showToast(`Đã gửi lệnh ${label} tới ${targetIds.length} máy`);
  };

  const persistConfig = async (overrides: Partial<Parameters<typeof saveAppConfig>[0]> = {}) => {
    await saveAppConfig({
      role,
      teacher_name: teacherName,
      port,
      passphrase,
      admin_password: adminPassword,
      machine_name: machineName,
      student_name: studentName,
      teacher_ip: savedTeacherIp,
      broadcast_fps: broadcastFps,
      broadcast_width: broadcastWidth,
      ...overrides,
    });
  };

  const handleRestartServer = async () => {
    await persistConfig();
    await stopTeacherServer();
    await startTeacherServer(port, passphrase, teacherName);
    setSysInfo((prev) => ({ ...prev, server_running: true }));
    showToast(`Đã lưu vào AppData & khởi động lại máy chủ cổng ${port}`);
  };

  const handleOpenFirewall = async () => {
    try {
      await openLanFirewall(port);
      showToast(`Đã mở cổng Firewall Windows (TCP ${port} & UDP 5601) cho mạng LAN!`);
    } catch (err) {
      showToast(String(err));
    }
  };

  const switchToStudentRole = async () => {
    await stopTeacherServer();
    setSysInfo((prev) => ({ ...prev, server_running: false, broadcasting: false }));
    setRole("student");
    await persistConfig({ role: "student" });
  };

  const switchToTeacherRole = async () => {
    setRole("teacher");
    await persistConfig({ role: "teacher" });
    try {
      await startTeacherServer(port, passphrase, teacherName);
      setSysInfo((prev) => ({ ...prev, server_running: true }));
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleCheckOnlineUpdate = async () => {
    setCheckingUpdate(true);
    try {
      const res = await checkAndInstallOnlineUpdate((m) => setUpdateStatus(m));
      setUpdateStatus(res.message);
      showToast(res.message);
    } catch (err) {
      const msg = `Lỗi kiểm tra cập nhật: ${String(err)}`;
      setUpdateStatus(msg);
      showToast(msg);
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleOfflineUpdate = async () => {
    const ok = await pickAndInstallLocalUpdate();
    if (ok) showToast("Đang mở bộ cài cập nhật Offline...");
  };

  const handlePushLanUpdate = async () => {
    const res = await pickAndPushLanUpdate(targetIds);
    if (res) {
      const msg = `Đã đẩy bản cập nhật qua LAN tới ${res.sent} máy học sinh (tự xác thực SHA-256 & cài âm thầm)`;
      setUpdateStatus(msg);
      showToast(msg);
    }
  };

  if (role === "student") {
    return (
      <StudentMode
        defaultPassphrase={passphrase}
        adminPassword={adminPassword}
        defaultPort={port}
        initialMachineName={machineName}
        initialStudentName={studentName}
        initialTeacherIp={savedTeacherIp}
        onSaveStudentPrefs={(prefs) => {
          setMachineName(prefs.machine_name);
          setStudentName(prefs.student_name);
          setSavedTeacherIp(prefs.teacher_ip);
          void persistConfig({ role: "student", ...prefs });
        }}
        onBackToTeacher={switchToTeacherRole}
      />
    );
  }

  const gridColsClass =
    cardSize === "sm"
      ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
      : cardSize === "lg"
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 flex flex-col justify-between border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 p-4">
        <div className="space-y-6">
          <Logo size={40} subtitle="v1.1 • by thanhpv" />

          <nav className="space-y-1">
            {[
              { id: "monitor" as NavTab, label: "Giám sát lớp học", icon: Monitor },
              { id: "broadcast" as NavTab, label: "Trình chiếu", icon: Cast },
              { id: "files" as NavTab, label: "Thu & Phát bài", icon: FolderUp },
              { id: "settings" as NavTab, label: "Cài đặt & Bản quyền", icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.id === "monitor" && handCount > 0 && (
                    <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                      {handCount} ✋
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Network Status Card */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <Wifi className="w-3.5 h-3.5" />
                {sysInfo.server_running ? "Máy chủ LAN sẵn sàng" : "Chưa bật máy chủ"}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 font-mono">
              <div>IP: {sysInfo.local_ip}:{port}</div>
              <div>Trực tuyến: {onlineCount}/{students.length} máy</div>
            </div>
            <button
              type="button"
              onClick={() => setDemoMode((d) => !d)}
              className="w-full mt-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3 h-3 text-blue-500" />
              {demoMode ? "Đang xem: Phòng mẫu (Demo)" : "Đang dùng: Phòng máy thật"}
            </button>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="space-y-2 pt-4 border-t border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={switchToStudentRole}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <Laptop className="w-3.5 h-3.5" />
            Mở chế độ Máy Học Sinh
          </button>

          <div className="flex items-center justify-between px-1 pt-1">
            <span className="text-[11px] text-slate-400">© 2026 thanhpv</span>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              title="Đổi giao diện Sáng / Tối"
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Action Ribbon */}
        <header className="flex-shrink-0 px-6 py-3.5 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur flex flex-wrap items-center gap-2 justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBroadcast}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                sysInfo.broadcasting
                  ? "bg-rose-600 text-white shadow-md shadow-rose-600/25"
                  : "bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20"
              }`}
            >
              <Cast className="w-3.5 h-3.5" />
              {sysInfo.broadcasting ? "Dừng trình chiếu" : "Trình chiếu"}
            </button>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

            <button
              type="button"
              onClick={() => handleLock(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 hover:bg-amber-100"
            >
              <Lock className="w-3.5 h-3.5" /> Khóa máy
            </button>
            <button
              type="button"
              onClick={() => handleLock(false)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <Unlock className="w-3.5 h-3.5" /> Mở khóa
            </button>

            <button
              type="button"
              onClick={() => handleInternet(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60 hover:bg-rose-100"
            >
              <WifiOff className="w-3.5 h-3.5" /> Chặn mạng
            </button>
            <button
              type="button"
              onClick={() => handleInternet(false)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <Globe className="w-3.5 h-3.5" /> Mở mạng
            </button>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

            <button
              type="button"
              onClick={() => setUrlModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <Send className="w-3.5 h-3.5" /> Mở Web/App
            </button>
            <button
              type="button"
              onClick={() => setMsgModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Nhắn tin
            </button>
            <button
              type="button"
              onClick={handleDistributeFile}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 hover:bg-emerald-100"
            >
              <Upload className="w-3.5 h-3.5" /> Phát tệp
            </button>
            <button
              type="button"
              onClick={handleCollectWork}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/60 hover:bg-cyan-100"
            >
              <Download className="w-3.5 h-3.5" /> Thu bài
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handlePower(true)}
              title="Khởi động lại máy đã chọn"
              className="p-2 rounded-xl text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handlePower(false)}
              title="Tắt máy đã chọn"
              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <Power className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body Views */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "monitor" && (
            <div className="space-y-4">
              {/* Sub-toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500"
                  >
                    {selectedIds.length === filteredStudents.length && filteredStudents.length > 0 ? (
                      <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    {selectedIds.length > 0
                      ? `Đã chọn ${selectedIds.length} máy`
                      : "Chọn tất cả (mặc định: cả lớp)"}
                  </button>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Tìm tên máy, học sinh..."
                      className="pl-8 pr-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none focus:ring-2 focus:ring-blue-500 w-56"
                    />
                  </div>
                </div>

                {/* Card Size Switcher */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  {(["sm", "md", "lg"] as CardSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setCardSize(sz)}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                        cardSize === sz
                          ? "bg-blue-600 text-white"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      }`}
                    >
                      {sz === "sm" ? "Nhỏ" : sz === "md" ? "Vừa" : "Lớn"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Student Grid */}
              {filteredStudents.length === 0 ? (
                <div className="py-20 text-center space-y-2 text-slate-400">
                  <Monitor className="w-12 h-12 mx-auto opacity-30" />
                  <p className="text-sm font-medium">Chưa có máy học sinh nào kết nối</p>
                  <p className="text-xs">
                    Mở ứng dụng Lớp Học Tin ở chế độ Máy Học Sinh trong cùng mạng LAN để tự động kết nối.
                  </p>
                </div>
              ) : (
                <div className={`grid gap-4 ${gridColsClass}`}>
                  {filteredStudents.map((s) => (
                    <StudentCard
                      key={s.id}
                      student={s}
                      selected={selectedIds.includes(s.id)}
                      onToggleSelect={toggleSelect}
                      onZoom={setZoomStudent}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "broadcast" && (
            <div className="max-w-2xl space-y-5">
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div>
                  <h2 className="text-lg font-bold">Trình chiếu màn hình Giáo viên</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Nén khung hình 1 lần trên lõi Rust đa luồng và phát đồng thời qua kênh AES-256-GCM — mượt mà, không gây nghẽn máy giáo viên.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                      Tốc độ khung hình (FPS)
                    </label>
                    <select
                      value={broadcastFps}
                      onChange={(e) => setBroadcastFps(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    >
                      <option value={10}>10 FPS (Tiết kiệm băng thông)</option>
                      <option value={15}>15 FPS (Cân bằng — Khuyên dùng)</option>
                      <option value={24}>24 FPS (Mượt cho video/thao tác nhanh)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                      Độ phân giải chiều ngang
                    </label>
                    <select
                      value={broadcastWidth}
                      onChange={(e) => setBroadcastWidth(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    >
                      <option value={1024}>1024 px (Nhẹ)</option>
                      <option value={1280}>1280 px (HD — Khuyên dùng)</option>
                      <option value={1600}>1600 px (Sắc nét)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleBroadcast}
                  className={`w-full py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    sysInfo.broadcasting
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20"
                  }`}
                >
                  <Cast className="w-4 h-4" />
                  {sysInfo.broadcasting
                    ? "Dừng trình chiếu ngay"
                    : `Bắt đầu trình chiếu tới ${targetIds.length} máy`}
                </button>
              </div>
            </div>
          )}

          {tab === "files" && (
            <div className="max-w-3xl space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm">Phát tệp cho học sinh</h3>
                  <p className="text-xs text-slate-500">
                    Gửi bài tập, hình ảnh, tệp Scratch/Python vào thư mục <code className="font-mono">Desktop\TaiLieu_LopHocTin</code> của học sinh.
                  </p>
                  <button
                    type="button"
                    onClick={handleDistributeFile}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Chọn tệp & Gửi ({targetIds.length} máy)
                  </button>
                </div>

                <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center">
                    <Download className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm">Thu bài tự động (ZIP)</h3>
                  <input
                    value={collectFolder}
                    onChange={(e) => setCollectFolder(e.target.value)}
                    placeholder="Tên thư mục trên Desktop HS"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={handleCollectWork}
                    className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold"
                  >
                    Thu bài từ {targetIds.length} máy
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-bold text-sm">Lịch sử bài đã thu</h3>
                {collectedList.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Chưa có bài nộp nào trong phiên này.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {collectedList.map((item, i) => (
                      <div key={i} className="py-2.5 flex items-center justify-between gap-4">
                        <div>
                          <span className="font-bold">{item.machine_name}</span>
                          <span className="text-slate-400 ml-2 font-mono">{item.dest}</span>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-semibold">
                            {item.files} tệp
                          </span>
                          <span className="text-slate-400">{item.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "settings" && (
            <div className="max-w-2xl space-y-5">
              {/* Server Config */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-blue-600" />
                  Cấu hình Phòng máy & Bảo mật LAN
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Tên phòng máy
                    </label>
                    <input
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Cổng TCP
                    </label>
                    <input
                      type="number"
                      value={port}
                      onChange={(e) => setPort(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Mật khẩu mã hóa phòng máy (AES-256-GCM)
                    </label>
                    <input
                      type="password"
                      value={passphrase}
                      onChange={(e) => setPassphrase(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Mật khẩu chuyển đổi Học sinh → Giáo viên
                    </label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleRestartServer}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    Lưu & Áp dụng cấu hình
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenFirewall}
                    className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 hover:bg-amber-100 text-xs font-semibold"
                  >
                    Mở cổng Firewall LAN (TCP {port} / UDP 5601)
                  </button>
                </div>
              </div>

              {/* Hybrid Update Center (Online GitHub + Offline + LAN Push) */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <CloudDownload className="w-5 h-5 text-cyan-600" />
                  Cập nhật phần mềm (2 tầng: Online & Đẩy qua LAN)
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Dữ liệu cấu hình được lưu an toàn trong <code className="font-mono">%APPDATA%\vn.thanhpv.lophoc-tin</code> nên nâng cấp không bao giờ mất cài đặt phòng máy.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={checkingUpdate}
                    onClick={handleCheckOnlineUpdate}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CloudDownload className="w-4 h-4" />
                    {checkingUpdate ? "Đang kiểm tra..." : "Kiểm tra bản mới (GitHub)"}
                  </button>
                  <button
                    type="button"
                    onClick={handleOfflineUpdate}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold"
                  >
                    Cài bản cập nhật từ tệp (.msi/.exe)
                  </button>
                  <button
                    type="button"
                    onClick={handlePushLanUpdate}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Đẩy cập nhật cho {targetIds.length} máy HS qua LAN
                  </button>
                </div>
                {updateStatus && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
                    {updateStatus}
                  </div>
                )}
              </div>

              {/* About & Copyright Card */}
              <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-600/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/15 p-1 backdrop-blur">
                      <img src="/logo.png" alt="Logo Lớp Học Tin" className="w-full h-full rounded-xl object-cover" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold tracking-tight">Lớp Học Tin</h3>
                      <p className="text-xs text-blue-100">Phiên bản 1.1.0 • Nền tảng Tauri v2 (Rust + React)</p>
                    </div>
                  </div>
                  <Info className="w-5 h-5 text-blue-100" />
                </div>
                <p className="text-xs text-blue-50/90 leading-relaxed">
                  Phần mềm quản lý phòng máy và hỗ trợ giảng dạy Tin học qua mạng LAN — tối ưu hiệu năng, không thu thập dữ liệu ngầm, mã hóa chuẩn AES-256-GCM.
                </p>
                <div className="pt-3 border-t border-white/20 flex flex-wrap items-center justify-between text-xs font-medium">
                  <span>Tác giả & Phát triển: <strong>thanhpv</strong></span>
                  <span>Bản quyền © 2026 thanhpv. Bảo lưu mọi quyền.</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Zoom Student Modal */}
      {zoomStudent && (
        <div
          onClick={() => setZoomStudent(null)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">{zoomStudent.machine_name}</h3>
                <p className="text-xs text-slate-500">
                  {zoomStudent.student_name} • {zoomStudent.ip}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomStudent(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-slate-950 flex items-center justify-center">
              {zoomStudent.thumbnail_b64 ? (
                <img
                  src={`data:image/jpeg;base64,${zoomStudent.thumbnail_b64}`}
                  alt={zoomStudent.machine_name}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-slate-500 text-sm flex flex-col items-center gap-2">
                  <Monitor className="w-10 h-10 opacity-40" />
                  Đang chờ tín hiệu màn hình từ {zoomStudent.machine_name}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Send Message Modal */}
      {msgModalOpen && (
        <div
          onClick={() => setMsgModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800"
          >
            <h3 className="font-bold text-sm">Gửi tin nhắn tới {targetIds.length} máy</h3>
            <textarea
              rows={3}
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Nhập thông báo cho học sinh..."
              className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMsgModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSendMessage}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white"
              >
                Gửi ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Open URL/App Modal */}
      {urlModalOpen && (
        <div
          onClick={() => setUrlModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800"
          >
            <h3 className="font-bold text-sm">Mở nhanh trang web hoặc ứng dụng ({targetIds.length} máy)</h3>
            <input
              value={urlText}
              onChange={(e) => setUrlText(e.target.value)}
              placeholder="VD: https://scratch.mit.edu hoặc notepad"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUrlModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleOpenUrl}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white"
              >
                Mở trên máy HS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
