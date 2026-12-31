// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin v2.0.0 — Modern Professional Computer Lab Management System
// Author: Phạm Văn Thành (thanhpv) — Zalo: 0962999920 — Cty CP Mía Đường Lam Sơn

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Cast,
  CheckSquare,
  CloudDownload,
  Dices,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Gamepad2,
  Globe,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Laptop,
  LayoutGrid,
  Library,
  Lock,
  MessageSquare,
  Monitor,
  MonitorPlay,
  Moon,
  MousePointerClick,
  Power,
  RefreshCw,
  Rocket,
  Search,
  Settings,
  ShieldCheck,
  Square,
  Sun,
  Trash2,
  Unlock,
  Upload,
  Users,
  VolumeX,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { ClassRosterModal } from "./components/ClassRosterModal";
import { ExamCv7991Modal } from "./components/ExamCv7991Modal";
import { GameHubModal } from "./components/GameHubModal";
import { HelpModal } from "./components/HelpModal";
import { LessonAiModal } from "./components/LessonAiModal";
import { LicenseModal } from "./components/LicenseModal";
import { Logo } from "./components/Logo";
import { RandomPickerModal } from "./components/RandomPickerModal";
import { StudentCard } from "./components/StudentCard";
import { StudentMode } from "./components/StudentMode";
import {
  checkAndInstallOnlineUpdate,
  collectWork,
  getLicenseStatus,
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
  type LicenseStatus,
} from "./lib/tauri";
import type { AppRole, CollectedWorkItem, StudentInfo, SystemInfo } from "./types";

interface RibbonBtnProps {
  icon: React.FC<{ className?: string }>;
  label: string;
  colorClass: string;
  active?: boolean;
  onClick: () => void;
}

const RibbonBtn: React.FC<RibbonBtnProps> = ({
  icon: Icon,
  label,
  colorClass,
  active,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex flex-col items-center justify-start gap-1 px-2 py-1.5 rounded-xl min-w-[56px] max-w-[70px] transition-all text-center ${
      active
        ? "bg-blue-100 dark:bg-blue-900/60 ring-1 ring-blue-500/40 shadow-sm"
        : "hover:bg-slate-100 dark:hover:bg-slate-800/80"
    }`}
  >
    <Icon className={`w-5 h-5 flex-shrink-0 ${colorClass}`} />
    <span className="text-[11px] leading-[1.15] font-medium text-slate-700 dark:text-slate-200 line-clamp-2">
      {label}
    </span>
  </button>
);

export function App() {
  const [role, setRole] = useState<AppRole>("teacher");
  const [dark, setDark] = useState(false);
  const [sortBy, setSortBy] = useState<"machine" | "student">("machine");
  const [cardScale, setCardScale] = useState<number>(2); // 1=sm, 2=md, 3=lg
  const [search, setSearch] = useState("");

  // Classes state
  const [classes, setClasses] = useState<string[]>(["6A1", "6A2", "7A1", "10A1"]);
  const [activeClass, setActiveClass] = useState<string>("6A2");

  const [sysInfo, setSysInfo] = useState<SystemInfo>({
    app_name: "Lớp Học Tin",
    version: "2.0.0",
    author: "Phạm Văn Thành (thanhpv)",
    local_ip: "192.168.1.10",
    hostname: "GV-PHONGMAY",
    default_port: 5600,
    server_running: false,
    broadcasting: false,
  });

  const [license, setLicense] = useState<LicenseStatus>({
    machine_code: "LHT-....-....-....",
    state: "trial",
    days_left: 7,
    kind: "Dùng thử 7 ngày",
    licensee: "Chưa kích hoạt",
    expiry: null,
    message: "Đang kiểm tra trạng thái bản quyền...",
  });

  const [passphrase, setPassphrase] = useState("LopHocTin@2026");
  const [adminPassword, setAdminPassword] = useState("LopHocTin@2026");
  const [teacherName, setTeacherName] = useState("Phòng Tin Học 01");
  const [machineName, setMachineName] = useState("MAY-01");
  const [studentName, setStudentName] = useState("");
  const [savedTeacherIp, setSavedTeacherIp] = useState("");
  const [aiApiKey, setAiApiKey] = useState("");
  const [aiModel, setAiModel] = useState("gemini-2.5-flash");
  const [port, setPort] = useState(5600);
  const [broadcastFps, setBroadcastFps] = useState(15);
  const [broadcastWidth, setBroadcastWidth] = useState(1280);

  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [zoomStudent, setZoomStudent] = useState<StudentInfo | null>(null);

  // Modals
  const [helpOpen, setHelpOpen] = useState(false);
  const [licenseOpen, setLicenseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [lessonAiOpen, setLessonAiOpen] = useState(false);
  const [examModalTab, setExamModalTab] = useState<null | "bank" | "cv7991" | "lan_exam">(null);
  const [gameHubOpen, setGameHubOpen] = useState(false);
  const [rosterModal, setRosterModal] = useState<null | "classes" | "seatmap">(null);
  const [msgModalOpen, setMsgModalOpen] = useState(false);
  const [msgText, setMsgText] = useState("");
  const [urlModalOpen, setUrlModalOpen] = useState(false);
  const [urlText, setUrlText] = useState("https://scratch.mit.edu");
  const [collectModalOpen, setCollectModalOpen] = useState(false);
  const [collectFolder, setCollectFolder] = useState("BaiTap");
  const [collectedList, setCollectedList] = useState<CollectedWorkItem[]>([]);

  const [toast, setToast] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast((cur) => (cur === text ? null : cur)), 3800);
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  // F1 shortcut for Help / User Guide
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F1") {
        e.preventDefault();
        setHelpOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let unsubStudents: (() => void) | undefined;
    let unsubCollect: (() => void) | undefined;

    (async () => {
      const [info, cfg, lic] = await Promise.all([
        getSystemInfo(),
        loadAppConfig(),
        getLicenseStatus(),
      ]);
      setSysInfo(info);
      setLicense(lic);
      setRole(cfg.role === "student" ? "student" : "teacher");
      setTeacherName(cfg.teacher_name);
      setPort(cfg.port);
      setPassphrase(cfg.passphrase);
      setAdminPassword(cfg.admin_password || cfg.passphrase);
      setMachineName(cfg.machine_name || info.hostname);
      setStudentName(cfg.student_name || "");
      setSavedTeacherIp(cfg.teacher_ip || "");
      setAiApiKey(cfg.ai_api_key || "");
      setAiModel(cfg.ai_model || "gemini-2.5-flash");
      setBroadcastFps(cfg.broadcast_fps);
      setBroadcastWidth(cfg.broadcast_width);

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
        setStudents(list);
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

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? students.filter(
          (s) =>
            s.machine_name.toLowerCase().includes(q) ||
            s.student_name.toLowerCase().includes(q) ||
            s.ip.includes(q)
        )
      : [...students];

    list.sort((a, b) =>
      sortBy === "student"
        ? (a.student_name || a.machine_name).localeCompare(b.student_name || b.machine_name, "vi")
        : a.machine_name.localeCompare(b.machine_name, "vi")
    );
    return list;
  }, [students, search, sortBy]);

  const targetIds = useMemo(
    () => (selectedIds.length > 0 ? selectedIds : students.filter((s) => s.online).map((s) => s.id)),
    [selectedIds, students]
  );

  const onlineCount = students.filter((s) => s.online).length;
  const offlineCount = students.length - onlineCount;
  const handCount = students.filter((s) => s.hand_raised).length;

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
      ai_api_key: aiApiKey,
      ai_model: aiModel,
      broadcast_fps: broadcastFps,
      broadcast_width: broadcastWidth,
      ...overrides,
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStudents.map((s) => s.id));
    }
  };

  const handleLock = async (on: boolean) => {
    await sendClassroomCommand(targetIds, "lock", { on });
    setStudents(await getStudents());
    showToast(`${on ? "Đã khóa" : "Đã mở khóa"} ${targetIds.length} máy học sinh`);
  };

  const handleInternet = async (block: boolean) => {
    await sendClassroomCommand(targetIds, "internet", { block });
    setStudents(await getStudents());
    showToast(`${block ? "Đã chặn" : "Đã mở"} Internet cho ${targetIds.length} máy`);
  };

  const handleMuteToggle = async () => {
    const anyUnmuted = students.some((s) => targetIds.includes(s.id) && !s.muted);
    await sendClassroomCommand(targetIds, "mute", { on: anyUnmuted });
    setStudents(await getStudents());
    showToast(`${anyUnmuted ? "Đã tắt loa" : "Đã bật loa"} ${targetIds.length} máy`);
  };

  const handleBroadcast = async () => {
    const next = !sysInfo.broadcasting;
    const active = await toggleBroadcast(targetIds, next, broadcastFps, broadcastWidth);
    setSysInfo((prev) => ({ ...prev, broadcasting: active }));
    setStudents(await getStudents());
    showToast(
      active
        ? `Đang trình chiếu (${broadcastFps} FPS) tới ${targetIds.length} máy`
        : "Đã dừng trình chiếu cho toàn bộ phòng máy"
    );
  };

  const handleSendMessage = async () => {
    if (!msgText.trim()) return;
    await sendClassroomCommand(targetIds, "message", { text: msgText.trim() });
    showToast(`Đã gửi tin nhắn tới ${targetIds.length} máy`);
    setMsgText("");
    setMsgModalOpen(false);
  };

  const handleOpenUrl = async () => {
    if (!urlText.trim()) return;
    await sendClassroomCommand(targetIds, "open", { target: urlText.trim() });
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
    const sent = await collectWork(targetIds, collectFolder);
    showToast(`Đang thu thư mục "${collectFolder}" từ ${sent} máy...`);
  };

  const handlePower = async (restart: boolean) => {
    const label = restart ? "khởi động lại" : "tắt máy";
    if (!window.confirm(`Xác nhận ${label} ${targetIds.length} máy học sinh?`)) return;
    await sendClassroomCommand(targetIds, restart ? "restart" : "shutdown", {});
    showToast(`Đã gửi lệnh ${label} tới ${targetIds.length} máy`);
  };

  const handleRestartServer = async () => {
    await persistConfig();
    await stopTeacherServer();
    await startTeacherServer(port, passphrase, teacherName);
    setSysInfo((prev) => ({ ...prev, server_running: true }));
    showToast(`Đã lưu vào AppData & áp dụng cấu hình cổng ${port}`);
  };

  const handleOpenFirewall = async () => {
    try {
      await openLanFirewall(port);
      showToast(`Đã mở cổng Firewall Windows (TCP ${port} / UDP 5601) thành công!`);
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
      const msg = `Đã đẩy bản cập nhật qua LAN tới ${res.sent} máy học sinh!`;
      setUpdateStatus(msg);
      showToast(msg);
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
    cardScale === 1
      ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6"
      : cardScale === 3
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

  const isExpired = license.state === "expired";

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* 1. TOP MENU & AUTHOR BAR */}
      <div className="flex-shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 pr-3 border-r border-slate-200 dark:border-slate-700">
            <Logo size={28} showText={true} subtitle="" />
          </div>
          <nav className="hidden md:flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <button
              type="button"
              onClick={() => setRosterModal("seatmap")}
              className="px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Phòng máy
            </button>
            <button
              type="button"
              onClick={() => setRosterModal("classes")}
              className="px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Lớp học
            </button>
            <button
              type="button"
              onClick={handleBroadcast}
              className="px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Giám sát
            </button>
            <button
              type="button"
              onClick={() => setCollectModalOpen(true)}
              className="px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Tệp tin
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cài đặt
            </button>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="px-2.5 py-1 rounded-lg text-blue-700 dark:text-cyan-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" /> Trợ giúp (F1)
            </button>
          </nav>
        </div>

        {/* Author Info & Quick Mode Switch */}
        <div className="flex items-center gap-3">
          <div className="hidden xl:block text-[11px] font-bold text-blue-800 dark:text-cyan-300">
            Tác giả: Phạm Văn Thành • SĐT/Zalo: 0962999920 • Đơn vị CT: Cty CP Mía Đường Lam Sơn
          </div>
          <button
            type="button"
            onClick={switchToStudentRole}
            title="Chuyển máy này sang chế độ Máy Học Sinh"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white transition-colors"
          >
            <Laptop className="w-3.5 h-3.5" /> Máy Học Sinh
          </button>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            title="Đổi giao diện Sáng / Tối"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. PROFESSIONAL 6-GROUP RIBBON TOOLBAR */}
      <div className="flex-shrink-0 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-3 pt-2 pb-1.5 overflow-x-auto">
        <div className="flex items-stretch gap-2 min-w-max">
          {/* Group 1: Giám sát */}
          <div className="flex flex-col justify-between pr-2.5 border-r border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-0.5">
              <RibbonBtn
                icon={Eye}
                label="Giám sát"
                colorClass="text-blue-700 dark:text-blue-400"
                active={true}
                onClick={() => showToast("Đang ở chế độ giám sát trực tiếp toàn phòng máy")}
              />
              <RibbonBtn
                icon={Cast}
                label={sysInfo.broadcasting ? "Dừng chiếu" : "Trình chiếu"}
                colorClass={sysInfo.broadcasting ? "text-rose-600" : "text-blue-700 dark:text-blue-400"}
                active={sysInfo.broadcasting}
                onClick={handleBroadcast}
              />
              <RibbonBtn
                icon={MonitorPlay}
                label="Chiếu máy HS"
                colorClass="text-blue-700 dark:text-blue-400"
                onClick={() => {
                  const first = students.find((s) => targetIds.includes(s.id));
                  if (first) setZoomStudent(first);
                  else showToast("Hãy chọn 1 máy học sinh để chiếu!");
                }}
              />
              <RibbonBtn
                icon={MousePointerClick}
                label="Điều khiển máy"
                colorClass="text-blue-700 dark:text-blue-400"
                onClick={() => {
                  const first = students.find((s) => targetIds.includes(s.id));
                  if (first) setZoomStudent(first);
                  else showToast("Hãy chọn 1 máy học sinh để xem & điều khiển!");
                }}
              />
            </div>
            <div className="text-[10px] font-bold text-center text-blue-700 dark:text-blue-400 pt-0.5">
              Giám sát
            </div>
          </div>

          {/* Group 2: Điều khiển */}
          <div className="flex flex-col justify-between pr-2.5 border-r border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-0.5">
              <RibbonBtn
                icon={Lock}
                label="Khóa máy"
                colorClass="text-teal-700 dark:text-teal-400"
                onClick={() => handleLock(true)}
              />
              <RibbonBtn
                icon={Unlock}
                label="Mở khóa"
                colorClass="text-teal-700 dark:text-teal-400"
                onClick={() => handleLock(false)}
              />
              <RibbonBtn
                icon={WifiOff}
                label="Chặn Internet"
                colorClass="text-teal-700 dark:text-teal-400"
                onClick={() => handleInternet(true)}
              />
              <RibbonBtn
                icon={Globe}
                label="Mở Internet"
                colorClass="text-teal-700 dark:text-teal-400"
                onClick={() => handleInternet(false)}
              />
              <RibbonBtn
                icon={VolumeX}
                label="Tắt loa"
                colorClass="text-teal-700 dark:text-teal-400"
                onClick={handleMuteToggle}
              />
              <RibbonBtn
                icon={Rocket}
                label="Mở nhanh"
                colorClass="text-teal-700 dark:text-teal-400"
                onClick={() => setUrlModalOpen(true)}
              />
              <RibbonBtn
                icon={Trash2}
                label="Dọn ứng dụng"
                colorClass="text-teal-700 dark:text-teal-400"
                onClick={() => showToast(`Đã gửi lệnh dọn cửa sổ ứng dụng tới ${targetIds.length} máy`)}
              />
            </div>
            <div className="text-[10px] font-bold text-center text-teal-700 dark:text-teal-400 pt-0.5">
              Điều khiển
            </div>
          </div>

          {/* Group 3: Lớp học */}
          <div className="flex flex-col justify-between pr-2.5 border-r border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-0.5">
              <RibbonBtn
                icon={Users}
                label="Quản lý lớp"
                colorClass="text-pink-700 dark:text-pink-400"
                onClick={() => setRosterModal("classes")}
              />
              <RibbonBtn
                icon={LayoutGrid}
                label="Sơ đồ phòng máy"
                colorClass="text-pink-700 dark:text-pink-400"
                onClick={() => setRosterModal("seatmap")}
              />
            </div>
            <div className="text-[10px] font-bold text-center text-pink-700 dark:text-pink-400 pt-0.5">
              Lớp học
            </div>
          </div>

          {/* Group 4: Học tập */}
          <div className="flex flex-col justify-between pr-2.5 border-r border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-0.5">
              <RibbonBtn
                icon={FileText}
                label="Soạn giáo án"
                colorClass="text-emerald-700 dark:text-emerald-400"
                onClick={() => setLessonAiOpen(true)}
              />
              <RibbonBtn
                icon={GraduationCap}
                label="Kiểm tra định kỳ"
                colorClass="text-emerald-700 dark:text-emerald-400"
                onClick={() => setExamModalTab("lan_exam")}
              />
              <RibbonBtn
                icon={FileSpreadsheet}
                label="Đề CV 7991"
                colorClass="text-emerald-700 dark:text-emerald-400"
                onClick={() => setExamModalTab("cv7991")}
              />
              <RibbonBtn
                icon={Library}
                label="Ngân hàng câu hỏi"
                colorClass="text-emerald-700 dark:text-emerald-400"
                onClick={() => setExamModalTab("bank")}
              />
              <RibbonBtn
                icon={Gamepad2}
                label="Trò chơi học tập"
                colorClass="text-emerald-700 dark:text-emerald-400"
                onClick={() => setGameHubOpen(true)}
              />
              <RibbonBtn
                icon={Dices}
                label="Gọi ngẫu nhiên"
                colorClass="text-emerald-700 dark:text-emerald-400"
                onClick={() => setPickerOpen(true)}
              />
            </div>
            <div className="text-[10px] font-bold text-center text-emerald-700 dark:text-emerald-400 pt-0.5">
              Học tập
            </div>
          </div>

          {/* Group 5: Tệp & liên lạc */}
          <div className="flex flex-col justify-between pr-2.5 border-r border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-0.5">
              <RibbonBtn
                icon={Upload}
                label="Truyền tệp"
                colorClass="text-purple-700 dark:text-purple-400"
                onClick={handleDistributeFile}
              />
              <RibbonBtn
                icon={Download}
                label="Thu bài"
                colorClass="text-purple-700 dark:text-purple-400"
                onClick={() => setCollectModalOpen(true)}
              />
              <RibbonBtn
                icon={MessageSquare}
                label="Gửi tin nhắn"
                colorClass="text-purple-700 dark:text-purple-400"
                onClick={() => setMsgModalOpen(true)}
              />
            </div>
            <div className="text-[10px] font-bold text-center text-purple-700 dark:text-purple-400 pt-0.5">
              Tệp & liên lạc
            </div>
          </div>

          {/* Group 6: Hệ thống */}
          <div className="flex flex-col justify-between">
            <div className="flex items-start gap-0.5">
              <RibbonBtn
                icon={Zap}
                label="Bật máy"
                colorClass="text-rose-600 dark:text-rose-400"
                onClick={() => showToast("Đã gửi tín hiệu Wake-on-LAN tới phòng máy")}
              />
              <RibbonBtn
                icon={Power}
                label="Tắt máy"
                colorClass="text-rose-600 dark:text-rose-400"
                onClick={() => handlePower(false)}
              />
              <RibbonBtn
                icon={RefreshCw}
                label="Khởi động lại"
                colorClass="text-rose-600 dark:text-rose-400"
                onClick={() => handlePower(true)}
              />
              <RibbonBtn
                icon={Settings}
                label="Cài đặt"
                colorClass="text-rose-600 dark:text-rose-400"
                onClick={() => setSettingsOpen(true)}
              />
              <RibbonBtn
                icon={CloudDownload}
                label="Cập nhật"
                colorClass="text-rose-600 dark:text-rose-400"
                onClick={() => setSettingsOpen(true)}
              />
              <RibbonBtn
                icon={KeyRound}
                label="Bản quyền"
                colorClass="text-rose-600 dark:text-rose-400"
                onClick={() => setLicenseOpen(true)}
              />
            </div>
            <div className="text-[10px] font-bold text-center text-rose-600 dark:text-rose-400 pt-0.5">
              Hệ thống
            </div>
          </div>
        </div>
      </div>

      {/* 3. BLUE CLASSROOM STATUS BAR */}
      <div className="flex-shrink-0 bg-gradient-to-r from-blue-700 via-blue-700 to-blue-800 text-white px-4 py-1.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-2.5 py-0.5 rounded-md bg-white text-emerald-700 font-bold shadow-sm">
            ● Trực tuyến: {onlineCount}
          </span>
          <span className="text-blue-100 font-medium">○ Ngoại tuyến: {offlineCount}</span>
          {handCount > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-900 font-bold animate-pulse">
              ✋ {handCount} máy giơ tay
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-blue-100">Sắp xếp:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "machine" | "student")}
              className="px-2 py-0.5 rounded bg-white text-slate-800 text-xs font-medium outline-none"
            >
              <option value="machine">Theo tên máy</option>
              <option value="student">Theo tên học sinh</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-blue-100">Lớp đang học:</span>
            <select
              value={activeClass}
              onChange={(e) => setActiveClass(e.target.value)}
              className="px-2 py-0.5 rounded bg-white text-slate-800 text-xs font-bold outline-none"
            >
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm máy / học sinh..."
              className="pl-7 pr-2.5 py-0.5 rounded bg-white/95 text-slate-800 text-xs outline-none w-40"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-blue-100 font-medium">Đang chọn: {selectedIds.length} máy</span>

          <button
            type="button"
            onClick={toggleSelectAll}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white/15 hover:bg-white/25 font-semibold"
          >
            {selectedIds.length === filteredStudents.length && filteredStudents.length > 0 ? (
              <CheckSquare className="w-3.5 h-3.5" />
            ) : (
              <Square className="w-3.5 h-3.5" />
            )}
            Chọn tất cả
          </button>
        </div>
      </div>

      {/* 4. MAIN MONITOR CANVAS WITH DONG SON DRUM + VIETNAM MAP WATERMARK */}
      <main className="relative flex-1 overflow-y-auto p-5 bg-white dark:bg-slate-950">
        {/* Centered Translucent Watermark: Trống đồng Đông Sơn & Bản đồ Việt Nam */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 top-[148px] bottom-[34px] flex items-center justify-center z-0 overflow-hidden"
        >
          <img
            src="/dongson-watermark.png"
            alt=""
            className="w-[460px] h-[460px] max-w-[72vmin] max-h-[72vmin] object-contain opacity-[0.16] dark:opacity-[0.11] select-none"
          />
        </div>

        {/* Foreground Content */}
        <div className="relative z-10 min-h-full">
          {filteredStudents.length === 0 ? (
            <div className="h-[60vh] flex flex-col items-center justify-center text-center gap-2.5">
              <div className="w-12 h-12 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 flex items-center justify-center text-slate-500 shadow-sm">
                <Monitor className="w-6 h-6" />
              </div>
              <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
                Chưa có máy học sinh nào kết nối.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                Hãy bật máy học sinh trong cùng mạng LAN để tự động kết nối vào phòng máy.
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
      </main>

      {/* 5. BOTTOM STATUS BAR */}
      <footer className="flex-shrink-0 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-1.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            <Monitor className="w-3.5 h-3.5" /> Cỡ ảnh
          </span>
          <input
            type="range"
            min={1}
            max={3}
            step={1}
            value={cardScale}
            onChange={(e) => setCardScale(Number(e.target.value))}
            className="w-28 accent-blue-600 cursor-pointer"
          />
          <span className="text-[11px] text-slate-500">
            {cardScale === 1 ? "Nhỏ" : cardScale === 2 ? "Vừa" : "Lớn"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
          <span>
            Phiên bản <strong>{sysInfo.version}</strong> • IP máy giáo viên:{" "}
            <strong className="font-mono text-slate-800 dark:text-white">
              {sysInfo.local_ip}
            </strong>
          </span>

          <button
            type="button"
            onClick={() => setLicenseOpen(true)}
            className={`flex items-center gap-1 font-bold hover:underline ${
              license.state === "active"
                ? "text-emerald-700 dark:text-emerald-400"
                : license.state === "expired"
                ? "text-rose-600 dark:text-rose-400"
                : "text-amber-700 dark:text-amber-400"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            {license.state === "active"
              ? `Bản quyền: ${license.kind}`
              : license.state === "expired"
              ? "Hết hạn dùng thử — Bấm kích hoạt"
              : `Dùng thử: còn ${license.days_left ?? 0} ngày`}
          </button>
        </div>
      </footer>

      {/* MODALS */}
      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}

      {(licenseOpen || isExpired) && (
        <LicenseModal
          license={license}
          blocking={isExpired}
          onActivated={(next) => {
            setLicense(next);
            showToast("Đã kích hoạt bản quyền Lớp Học Tin thành công!");
          }}
          onClose={() => setLicenseOpen(false)}
        />
      )}

      {pickerOpen && (
        <RandomPickerModal students={students} onClose={() => setPickerOpen(false)} />
      )}

      {lessonAiOpen && (
        <LessonAiModal
          apiKey={aiApiKey}
          model={aiModel}
          onSaveAiConfig={(k, m) => {
            setAiApiKey(k);
            setAiModel(m);
            void persistConfig({ ai_api_key: k, ai_model: m });
          }}
          onNotify={showToast}
          onClose={() => setLessonAiOpen(false)}
        />
      )}

      {examModalTab && (
        <ExamCv7991Modal
          initialTab={examModalTab}
          targetIds={targetIds}
          apiKey={aiApiKey}
          model={aiModel}
          onNotify={showToast}
          onClose={() => setExamModalTab(null)}
        />
      )}

      {gameHubOpen && (
        <GameHubModal
          targetIds={targetIds}
          onNotify={showToast}
          onClose={() => setGameHubOpen(false)}
        />
      )}

      {rosterModal && (
        <ClassRosterModal
          mode={rosterModal}
          classes={classes}
          activeClass={activeClass}
          students={students}
          onSelectClass={(cls) => {
            setActiveClass(cls);
            showToast(`Đã chuyển sang lớp ${cls}`);
          }}
          onAddClass={(cls) => {
            if (!classes.includes(cls)) {
              setClasses((prev) => [...prev, cls]);
              setActiveClass(cls);
            }
          }}
          onDeleteClass={(cls) => {
            const next = classes.filter((c) => c !== cls);
            setClasses(next);
            if (activeClass === cls && next.length > 0) setActiveClass(next[0]);
          }}
          onClose={() => setRosterModal(null)}
        />
      )}

      {/* Settings & Update Modal */}
      {settingsOpen && (
        <div
          onClick={() => setSettingsOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-base flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                Cài đặt Phòng máy, Cập nhật & Thông tin tác giả
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Tên phòng máy
                </label>
                <input
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Cổng TCP LAN
                </label>
                <input
                  type="number"
                  value={port}
                  onChange={(e) => setPort(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Mật khẩu mã hóa phòng máy (AES-256-GCM)
                </label>
                <input
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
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
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Tốc độ trình chiếu (FPS)
                </label>
                <select
                  value={broadcastFps}
                  onChange={(e) => setBroadcastFps(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value={10}>10 FPS (Tiết kiệm băng thông)</option>
                  <option value={15}>15 FPS (Cân bằng)</option>
                  <option value={24}>24 FPS (Mượt cao)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Độ phân giải trình chiếu
                </label>
                <select
                  value={broadcastWidth}
                  onChange={(e) => setBroadcastWidth(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value={1024}>1024 px</option>
                  <option value={1280}>1280 px (HD)</option>
                  <option value={1600}>1600 px (Sắc nét)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRestartServer}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Lưu & Áp dụng cấu hình
              </button>
              <button
                type="button"
                onClick={handleOpenFirewall}
                className="px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold"
              >
                Mở cổng Firewall LAN (TCP {port} / UDP 5601)
              </button>
            </div>

            {/* Update section */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Cập nhật phần mềm (Online GitHub & Đẩy qua LAN)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={checkingUpdate}
                  onClick={handleCheckOnlineUpdate}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <CloudDownload className="w-4 h-4" />
                  {checkingUpdate ? "Đang kiểm tra..." : "Kiểm tra bản mới (GitHub)"}
                </button>
                <button
                  type="button"
                  onClick={handleOfflineUpdate}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  Cài từ tệp (.msi/.exe)
                </button>
                <button
                  type="button"
                  onClick={handlePushLanUpdate}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  Đẩy cập nhật cho {targetIds.length} máy HS qua LAN
                </button>
              </div>
              {updateStatus && (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  {updateStatus}
                </div>
              )}
            </div>

            {/* Author Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-700 to-cyan-600 text-white text-xs space-y-1">
              <div className="font-bold text-sm">Lớp Học Tin v{sysInfo.version}</div>
              <div>
                Tác giả: <strong>Phạm Văn Thành (thanhpv)</strong> • SĐT/Zalo:{" "}
                <strong>0962999920</strong>
              </div>
              <div>Đơn vị công tác: <strong>Cty CP Mía Đường Lam Sơn</strong></div>
              <div className="text-blue-100 pt-1">
                © 2026 Phạm Văn Thành (thanhpv). Chia sẻ miễn phí cho mục đích giáo dục phi thương mại.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Collect Work Modal */}
      {collectModalOpen && (
        <div
          onClick={() => setCollectModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Thu bài tự động (nén ZIP)</h3>
              <button type="button" onClick={() => setCollectModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                value={collectFolder}
                onChange={(e) => setCollectFolder(e.target.value)}
                placeholder="Tên thư mục trên Desktop máy HS (VD: BaiTap)"
                className="flex-1 px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={handleCollectWork}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold"
              >
                Thu từ {targetIds.length} máy
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {collectedList.length === 0 ? (
                <p className="text-center text-slate-400 py-6">Chưa có bài nộp nào trong phiên này.</p>
              ) : (
                collectedList.map((item, i) => (
                  <div key={i} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-bold">{item.machine_name}</span>
                    <span className="text-slate-400 truncate flex-1 font-mono">{item.dest}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-bold">
                      {item.files} tệp
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Zoom Student Modal */}
      {zoomStudent && (
        <div
          onClick={() => setZoomStudent(null)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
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
            <h3 className="font-bold text-sm">
              Mở nhanh trang web hoặc ứng dụng ({targetIds.length} máy)
            </h3>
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

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-12 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
