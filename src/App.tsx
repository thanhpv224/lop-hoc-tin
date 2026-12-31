// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin v2.2.0 — Excel-Style Tabbed Ribbon, Setup Wizard, HD Zoom & Tray Agent
// Author: Phạm Văn Thành (thanhpv) — Zalo: 0962999920 — Cty CP Mía Đường Lam Sơn

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Cast,
  CheckCircle2,
  CheckSquare,
  CloudDownload,
  Dices,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  FolderPlus,
  Gamepad2,
  Globe,
  GraduationCap,
  HelpCircle,
  Keyboard,
  KeyboardOff,
  KeyRound,
  LayoutGrid,
  Library,
  Lock,
  MessageSquare,
  Monitor,
  MonitorPlay,
  Moon,
  MousePointerClick,
  Plus,
  Power,
  RefreshCw,
  Rocket,
  Search,
  Settings,
  ShieldAlert,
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
import { ExamCv7991Modal } from "./components/ExamCv7991Modal";
import { GameHubModal } from "./components/GameHubModal";
import { HelpModal } from "./components/HelpModal";
import { LessonAiModal } from "./components/LessonAiModal";
import { LicenseModal } from "./components/LicenseModal";
import { Logo } from "./components/Logo";
import { RandomPickerModal } from "./components/RandomPickerModal";
import { SetupWizard } from "./components/SetupWizard";
import { StudentCard } from "./components/StudentCard";
import { StudentMode } from "./components/StudentMode";
import { WakeOnLanModal } from "./components/WakeOnLanModal";
import { WebAppPolicyModal } from "./components/WebAppPolicyModal";
import {
  checkAndInstallOnlineUpdate,
  collectWork,
  createStudentFolders,
  getLicenseStatus,
  getStudents,
  getSystemInfo,
  hideToTray,
  listenEvent,
  loadAppConfig,
  openLanFirewall,
  openTeacherCollectFolder,
  pickAndDistributeFile,
  pickAndInstallLocalUpdate,
  pickAndPushLanUpdate,
  saveAppConfig,
  sendClassroomCommand,
  setStudentAutostart,
  startTeacherServer,
  stopTeacherServer,
  toggleBroadcast,
  type LicenseStatus,
} from "./lib/tauri";
import type { AppRole, CollectedWorkItem, StudentInfo, SystemInfo } from "./types";

type RibbonTab = "monitor" | "learning" | "materials" | "system";
type SettingsSubTab = "lab" | "classes" | "seatmap" | "update";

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
    className={`flex flex-col items-center justify-start gap-0.5 px-1.5 py-1 rounded-lg min-w-[50px] max-w-[66px] transition-all text-center ${
      active
        ? "bg-blue-100 dark:bg-blue-900/60 ring-1 ring-blue-500/40"
        : "hover:bg-slate-100 dark:hover:bg-slate-800/80"
    }`}
  >
    <Icon className={`w-[18px] h-[18px] flex-shrink-0 ${colorClass}`} />
    <span className="text-[10.5px] leading-[1.15] font-medium text-slate-700 dark:text-slate-200 line-clamp-2">
      {label}
    </span>
  </button>
);

export function App() {
  const [configLoaded, setConfigLoaded] = useState(false);
  const [setupDone, setSetupDone] = useState(true);
  const [role, setRole] = useState<AppRole>("teacher");
  const [dark, setDark] = useState(false);
  const [ribbonTab, setRibbonTab] = useState<RibbonTab>("monitor");
  const [sortBy, setSortBy] = useState<"machine" | "student">("machine");
  const [cardScale, setCardScale] = useState<number>(2);
  const [search, setSearch] = useState("");

  // Classes & SeatMap (now inside Settings tabs!)
  const [classes, setClasses] = useState<string[]>(["6A1", "6A2", "7A1", "10A1"]);
  const [activeClass, setActiveClass] = useState<string>("6A2");
  const [newClassInput, setNewClassInput] = useState("");
  const [seatLayout, setSeatLayout] = useState<"grid" | "ushape">(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("lht_seatmap_v1") || "{}");
      return saved.layout === "ushape" ? "ushape" : "grid";
    } catch {
      return "grid";
    }
  });
  const [seatCols, setSeatCols] = useState<number>(() => {
    try {
      return Number(JSON.parse(localStorage.getItem("lht_seatmap_v1") || "{}").cols) || 4;
    } catch {
      return 4;
    }
  });
  const [seatRows, setSeatRows] = useState<number>(() => {
    try {
      return Number(JSON.parse(localStorage.getItem("lht_seatmap_v1") || "{}").rows) || 5;
    } catch {
      return 5;
    }
  });
  const [uLeft, setULeft] = useState<number>(() => {
    try {
      return Number(JSON.parse(localStorage.getItem("lht_seatmap_v1") || "{}").uLeft) || 6;
    } catch {
      return 6;
    }
  });
  const [uBottom, setUBottom] = useState<number>(() => {
    try {
      return Number(JSON.parse(localStorage.getItem("lht_seatmap_v1") || "{}").uBottom) || 5;
    } catch {
      return 5;
    }
  });
  const [uRight, setURight] = useState<number>(() => {
    try {
      return Number(JSON.parse(localStorage.getItem("lht_seatmap_v1") || "{}").uRight) || 6;
    } catch {
      return 6;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        "lht_seatmap_v1",
        JSON.stringify({
          layout: seatLayout,
          cols: seatCols,
          rows: seatRows,
          uLeft,
          uBottom,
          uRight,
        })
      );
    } catch {
      // ignore
    }
  }, [seatLayout, seatCols, seatRows, uLeft, uBottom, uRight]);

  const [sysInfo, setSysInfo] = useState<SystemInfo>({
    app_name: "Lớp Học Tin",
    version: "2.2.0",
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

  // Sharp HD Zoom & Remote Control state
  const [zoomStudent, setZoomStudent] = useState<StudentInfo | null>(null);
  const [zoomHdFrame, setZoomHdFrame] = useState<string | null>(null);
  const [remoteControlOn, setRemoteControlOn] = useState(false);
  const zoomImgRef = useRef<HTMLImageElement | null>(null);
  const lastMoveSentRef = useRef<number>(0);

  // Modals
  const [helpOpen, setHelpOpen] = useState(false);
  const [licenseOpen, setLicenseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsSubTab>("lab");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [lessonAiOpen, setLessonAiOpen] = useState(false);
  const [examModalTab, setExamModalTab] = useState<null | "bank" | "cv7991" | "lan_exam">(null);
  const [gameHubOpen, setGameHubOpen] = useState(false);
  const [wolOpen, setWolOpen] = useState(false);
  const [webAppPolicyOpen, setWebAppPolicyOpen] = useState(false);
  const [msgModalOpen, setMsgModalOpen] = useState(false);
  const [msgText, setMsgText] = useState("");
  const [urlModalOpen, setUrlModalOpen] = useState(false);
  const [urlText, setUrlText] = useState("https://scratch.mit.edu");
  const [collectModalOpen, setCollectModalOpen] = useState(false);
  const [collectFolder, setCollectFolder] = useState("Bài tập HS làm");
  const [collectedList, setCollectedList] = useState<CollectedWorkItem[]>([]);

  const [toast, setToast] = useState<string | null>(null);
  const [disconnectAlert, setDisconnectAlert] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [studentUpdateLogs, setStudentUpdateLogs] = useState<
    Array<{ machine_name: string; message: string; time: string }>
  >([]);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const playAlertBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const beep = (startOffset: number, freq: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + startOffset);
        osc.stop(ctx.currentTime + startOffset + 0.19);
      };
      beep(0, 880);
      beep(0.22, 660);
    } catch {
      // ignore audio policy
    }
  };

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast((cur) => (cur === text ? null : cur)), 3800);
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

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
    let unsubHd: (() => void) | undefined;
    let unsubDisconnect: (() => void) | undefined;
    let unsubStudentUpd: (() => void) | undefined;
    let unsubFolders: (() => void) | undefined;

    (async () => {
      const [info, cfg, lic] = await Promise.all([
        getSystemInfo(),
        loadAppConfig(),
        getLicenseStatus(),
      ]);
      setSysInfo(info);
      setLicense(lic);
      setSetupDone(cfg.setup_done);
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
      setConfigLoaded(true);

      if (cfg.setup_done && cfg.role !== "student") {
        try {
          await startTeacherServer(
            cfg.port,
            cfg.passphrase,
            cfg.admin_password || cfg.passphrase,
            cfg.teacher_name
          );
          setSysInfo((prev) => ({ ...prev, server_running: true }));
        } catch (err) {
          showToast(String(err));
        }
      }

      unsubStudents = await listenEvent("students-changed", async () => {
        setStudents(await getStudents());
      });

      unsubHd = await listenEvent<{ id: string; b64: string }>("student-hd-frame", (frame) => {
        setZoomHdFrame(frame.b64);
      });

      unsubCollect = await listenEvent<{
        machine_name: string;
        student_name?: string;
        files: number;
        dest: string;
      }>("work-collected", (item) => {
        const time = new Date().toLocaleTimeString("vi-VN");
        setCollectedList((prev) => [{ ...item, time }, ...prev]);
        showToast(
          item.files > 0
            ? `Đã thu ${item.files} tệp từ ${item.machine_name} → Desktop\\Bài tập HS làm`
            : `${item.machine_name}: Thư mục bài tập hiện đang trống (0 tệp)`
        );
      });

      unsubFolders = await listenEvent<{ machine_name: string; folders: string[] }>(
        "student-folders-created",
        (ev) => {
          showToast(`Đã tạo thư mục "${ev.folders.join('" & "')}" trên ${ev.machine_name}`);
        }
      );

      unsubDisconnect = await listenEvent<{
        machine_name: string;
        student_name: string;
        ip: string;
        time: string;
      }>("student-disconnected", (ev) => {
        const who = ev.student_name ? `${ev.machine_name} (${ev.student_name})` : ev.machine_name;
        const msg = `⚠ CẢNH BÁO: ${who} [${ev.ip}] vừa bị ngắt kết nối lúc ${ev.time}!`;
        setDisconnectAlert(msg);
        playAlertBeep();
      });

      unsubStudentUpd = await listenEvent<{
        machine_name: string;
        message: string;
        time: string;
      }>("student-update-status", (ev) => {
        setStudentUpdateLogs((prev) => {
          const rest = prev.filter((x) => x.machine_name !== ev.machine_name);
          return [ev, ...rest];
        });
      });
    })();

    return () => {
      unsubStudents?.();
      unsubCollect?.();
      unsubHd?.();
      unsubDisconnect?.();
      unsubStudentUpd?.();
      unsubFolders?.();
    };
  }, []);

  // Request HD stream when opening Zoom (fast=true for smooth remote control)
  const openStudentZoom = async (s: StudentInfo, withControl = false) => {
    setZoomHdFrame(null);
    setZoomStudent(s);
    setRemoteControlOn(withControl);
    await sendClassroomCommand([s.id], "watch_hd", { on: true, fast: withControl });
  };

  const toggleRemoteControlMode = async () => {
    if (!zoomStudent) return;
    const next = !remoteControlOn;
    setRemoteControlOn(next);
    await sendClassroomCommand([zoomStudent.id], "watch_hd", { on: true, fast: next });
  };

  const closeStudentZoom = async () => {
    if (zoomStudent) {
      await sendClassroomCommand([zoomStudent.id], "watch_hd", { on: false, fast: false });
    }
    setRemoteControlOn(false);
    setZoomStudent(null);
    setZoomHdFrame(null);
  };

  // Compute exact normalized (0..1) mouse coordinates inside an object-contain image
  const getNormalizedMousePos = (e: React.MouseEvent<HTMLImageElement>) => {
    const img = zoomImgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return null;
    const rect = img.getBoundingClientRect();
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = rect.width / rect.height;

    let renderW = rect.width;
    let renderH = rect.height;
    let offsetX = 0;
    let offsetY = 0;
    if (boxRatio > imgRatio) {
      renderW = rect.height * imgRatio;
      offsetX = (rect.width - renderW) / 2;
    } else {
      renderH = rect.width / imgRatio;
      offsetY = (rect.height - renderH) / 2;
    }

    const x = (e.clientX - rect.left - offsetX) / renderW;
    const y = (e.clientY - rect.top - offsetY) / renderH;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    return { x, y };
  };

  const sendRemoteInput = (payload: Record<string, unknown>) => {
    if (!zoomStudent || !remoteControlOn) return;
    void sendClassroomCommand([zoomStudent.id], "remote_input", payload);
  };

  // Keyboard forwarding while Remote Control is active
  useEffect(() => {
    if (!zoomStudent || !remoteControlOn) return;

    const mapSpecialVk = (e: KeyboardEvent): number | null => {
      const map: Record<string, number> = {
        Backspace: 0x08,
        Tab: 0x09,
        Enter: 0x0d,
        Shift: 0x10,
        Control: 0x11,
        Alt: 0x12,
        CapsLock: 0x14,
        Escape: 0x1b,
        " ": 0x20,
        PageUp: 0x21,
        PageDown: 0x22,
        End: 0x23,
        Home: 0x24,
        ArrowLeft: 0x25,
        ArrowUp: 0x26,
        ArrowRight: 0x27,
        ArrowDown: 0x28,
        Insert: 0x2d,
        Delete: 0x2e,
        Meta: 0x5b,
        F1: 0x70, F2: 0x71, F3: 0x72, F4: 0x73, F5: 0x74, F6: 0x75,
        F7: 0x76, F8: 0x77, F9: 0x78, F10: 0x79, F11: 0x7a, F12: 0x7b,
      };
      if (e.key in map) return map[e.key];
      if (e.key.length === 1 && (e.ctrlKey || e.altKey)) {
        const code = e.key.toUpperCase().charCodeAt(0);
        if ((code >= 65 && code <= 90) || (code >= 48 && code <= 57)) return code;
      }
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Shift+Esc exits remote control mode cleanly on Teacher PC
      if (e.key === "Escape" && e.shiftKey) {
        e.preventDefault();
        setRemoteControlOn(false);
        return;
      }
      e.preventDefault();
      const specialVk = mapSpecialVk(e);
      if (specialVk !== null) {
        void sendClassroomCommand([zoomStudent.id], "remote_input", {
          kind: "key_down",
          vk: specialVk,
        });
      } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        void sendClassroomCommand([zoomStudent.id], "remote_input", {
          kind: "key_down",
          text: e.key,
        });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const specialVk = mapSpecialVk(e);
      if (specialVk !== null) {
        e.preventDefault();
        void sendClassroomCommand([zoomStudent.id], "remote_input", {
          kind: "key_up",
          vk: specialVk,
        });
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [zoomStudent, remoteControlOn]);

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
      setup_done: setupDone,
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

  const handleInputLock = async (on: boolean, customIds?: string[]) => {
    const ids = customIds ?? targetIds;
    if (ids.length === 0) {
      showToast("Chưa có máy học sinh trực tuyến nào!");
      return;
    }
    await sendClassroomCommand(ids, "input_lock", { on });
    setStudents(await getStudents());
    const scope =
      customIds
        ? "máy đang xem"
        : selectedIds.length > 0
        ? `${ids.length} máy đã đánh dấu`
        : `tất cả ${ids.length} máy`;
    showToast(`${on ? "Đã khóa chuột & bàn phím" : "Đã mở chuột & bàn phím"} cho ${scope}`);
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
      showToast(`Đã gửi tài liệu tới ${res.sent} máy (Desktop\\Tài liệu học)`);
    }
  };

  const handleCreateStudentFolders = async () => {
    if (targetIds.length === 0) {
      showToast("Chưa có máy học sinh trực tuyến nào để tạo thư mục!");
      return;
    }
    const sent = await createStudentFolders(targetIds);
    showToast(
      `Đã gửi lệnh tạo 2 thư mục "Tài liệu học" & "Bài tập HS làm" tới ${sent} máy học sinh`
    );
  };

  const handleCollectWork = async () => {
    if (targetIds.length === 0) {
      showToast("Chưa có máy học sinh trực tuyến nào để thu bài!");
      return;
    }
    const folder = collectFolder.trim() || "Bài tập HS làm";
    const sent = await collectWork(targetIds, folder);
    showToast(
      `Đang thu bài từ ${sent} máy về Desktop\\Bài tập HS làm (tự tạo thư mục nếu chưa có)...`
    );
  };

  const handleOpenTeacherCollectFolder = async () => {
    try {
      const path = await openTeacherCollectFolder();
      showToast(`Đã mở thư mục thu bài: ${path}`);
    } catch (err) {
      showToast(String(err));
    }
  };

  const handlePower = async (restart: boolean) => {
    const label = restart ? "khởi động lại" : "tắt máy";
    if (!window.confirm(`Xác nhận ${label} ${targetIds.length} máy học sinh?`)) return;
    await sendClassroomCommand(targetIds, restart ? "restart" : "shutdown", {});
    showToast(`Đã gửi lệnh ${label} tới ${targetIds.length} máy`);
  };

  const handleConfirmTeacherConfig = async () => {
    setSetupDone(true);
    setRole("teacher");
    await persistConfig({ setup_done: true, role: "teacher" });
    await stopTeacherServer();
    await startTeacherServer(port, passphrase, adminPassword, teacherName);
    setSysInfo((prev) => ({ ...prev, server_running: true }));
    showToast(`Đã xác nhận Máy Giáo Viên & lưu cấu hình (cổng ${port})`);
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

  const handleUpdateAllStudentsOnline = async () => {
    if (onlineCount === 0) {
      showToast("Chưa có máy học sinh trực tuyến nào để gửi lệnh cập nhật!");
      return;
    }
    setStudentUpdateLogs([]);
    const sent = await sendClassroomCommand([], "online_update", {});
    const msg = `Đã gửi lệnh cập nhật từ máy chủ GitHub tới tất cả ${sent} máy học sinh!`;
    setUpdateStatus(msg);
    showToast(msg);
  };

  const switchToTeacherRole = async () => {
    setRole("teacher");
    setSetupDone(true);
    try {
      await setStudentAutostart(false);
    } catch {
      // ignore if not elevated
    }
    await persistConfig({ setup_done: true, role: "teacher" });
    try {
      await startTeacherServer(port, passphrase, adminPassword, teacherName);
      setSysInfo((prev) => ({ ...prev, server_running: true }));
    } catch (err) {
      showToast(String(err));
    }
  };

  if (!configLoaded) return null;

  // First-Run Setup Wizard (Teacher vs Student selection)
  if (!setupDone) {
    return (
      <SetupWizard
        defaultHostname={sysInfo.hostname}
        onCompleteTeacher={async (cfg) => {
          setTeacherName(cfg.teacher_name);
          setPassphrase(cfg.passphrase);
          setAdminPassword(cfg.admin_password);
          setRole("teacher");
          setSetupDone(true);
          await persistConfig({
            setup_done: true,
            role: "teacher",
            teacher_name: cfg.teacher_name,
            passphrase: cfg.passphrase,
            admin_password: cfg.admin_password,
          });
          try {
            await startTeacherServer(port, cfg.passphrase, cfg.admin_password, cfg.teacher_name);
            setSysInfo((prev) => ({ ...prev, server_running: true }));
          } catch (err) {
            showToast(String(err));
          }
        }}
        onCompleteStudent={async (cfg) => {
          setMachineName(cfg.machine_name);
          setStudentName(cfg.student_name);
          setPassphrase(cfg.passphrase);
          setSavedTeacherIp(cfg.teacher_ip);
          setRole("student");
          setSetupDone(true);
          await persistConfig({
            setup_done: true,
            role: "student",
            machine_name: cfg.machine_name,
            student_name: cfg.student_name,
            passphrase: cfg.passphrase,
            teacher_ip: cfg.teacher_ip,
          });
          // Register Windows Task Scheduler auto-start + 1-min watchdog against Task Manager termination
          try {
            await setStudentAutostart(true);
          } catch {
            // ignore if non-admin
          }
          // Hide quietly to System Tray after initial student setup
          setTimeout(() => void hideToTray(), 1500);
        }}
      />
    );
  }

  if (role === "student") {
    return (
      <StudentMode
        defaultPassphrase={passphrase}
        adminPassword={adminPassword}
        defaultPort={port}
        initialMachineName={machineName}
        initialStudentName={studentName}
        initialTeacherIp={savedTeacherIp}
        autoConnect={true}
        onSaveStudentPrefs={(prefs) => {
          setMachineName(prefs.machine_name);
          setStudentName(prefs.student_name);
          setSavedTeacherIp(prefs.teacher_ip);
          void persistConfig({ setup_done: true, role: "student", ...prefs });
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
      {/* 1. EXCEL-STYLE TOP TAB BAR & AUTHOR BANNER */}
      <div className="flex-shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-2.5 pt-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="pb-1 pr-1.5 flex-shrink-0">
            <Logo size={24} showText={true} subtitle="" />
          </div>

          {/* Excel-style Ribbon Tabs (single-line compact) */}
          <nav className="flex items-end gap-0.5 text-[11.5px] font-bold whitespace-nowrap">
            {[
              { id: "monitor" as RibbonTab, label: "Giám sát & Điều khiển" },
              { id: "learning" as RibbonTab, label: "Học tập & Thi" },
              { id: "materials" as RibbonTab, label: "Tài liệu - Bài Tập" },
              { id: "system" as RibbonTab, label: "Hệ thống" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRibbonTab(t.id)}
                className={`px-2.5 py-1.5 rounded-t-lg border-b-2 transition-all ${
                  ribbonTab === t.id
                    ? "border-blue-600 text-blue-700 dark:text-cyan-400 bg-slate-50 dark:bg-slate-800/70"
                    : "border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                }`}
              >
                {t.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setSettingsTab("lab");
                setSettingsOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-t-lg border-b-2 border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 flex items-center gap-1"
            >
              <Settings className="w-3.5 h-3.5" /> Cài đặt
            </button>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="px-2.5 py-1.5 rounded-t-lg border-b-2 border-transparent text-blue-700 dark:text-cyan-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" /> Trợ giúp (F1)
            </button>
          </nav>
        </div>

        {/* Theme Toggle */}
        <div className="flex items-center gap-1.5 pb-1 flex-shrink-0">
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            title="Đổi giao diện Sáng / Tối"
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. COMPACT EXCEL-STYLE RIBBON CONTENT */}
      <div className="flex-shrink-0 bg-slate-50/90 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-2.5 py-1 overflow-x-auto">
        {ribbonTab === "monitor" && (
          <div className="flex items-stretch gap-1.5 min-w-max">
            {/* Group: Giám sát */}
            <div className="flex flex-col justify-between pr-1.5 border-r border-slate-200 dark:border-slate-800">
              <div className="flex items-start gap-0.5">
                <RibbonBtn
                  icon={Eye}
                  label="Giám sát"
                  colorClass="text-blue-700 dark:text-blue-400"
                  active={true}
                  onClick={() => showToast("Đang giám sát trực tiếp toàn phòng máy")}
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
                  label="Xem HD máy HS"
                  colorClass="text-blue-700 dark:text-blue-400"
                  onClick={() => {
                    const first = students.find((s) => targetIds.includes(s.id));
                    if (first) void openStudentZoom(first);
                    else showToast("Hãy chọn 1 máy học sinh để xem rõ nét HD!");
                  }}
                />
                <RibbonBtn
                  icon={MousePointerClick}
                  label="Điều khiển máy"
                  colorClass="text-blue-700 dark:text-blue-400"
                  onClick={() => {
                    const first = students.find((s) => targetIds.includes(s.id));
                    if (first) void openStudentZoom(first, true);
                    else showToast("Hãy chọn 1 máy học sinh để điều khiển chuột & bàn phím!");
                  }}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-blue-700 dark:text-blue-400">
                Giám sát
              </div>
            </div>

            {/* Group: Điều khiển */}
            <div className="flex flex-col justify-between pr-1.5 border-r border-slate-200 dark:border-slate-800">
              <div className="flex items-start gap-0.5">
                <RibbonBtn icon={Lock} label="Khóa máy" colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleLock(true)} />
                <RibbonBtn icon={Unlock} label="Mở khóa" colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleLock(false)} />
                <RibbonBtn icon={KeyboardOff} label="Khóa chuột phím" colorClass="text-orange-600 dark:text-orange-400" onClick={() => handleInputLock(true)} />
                <RibbonBtn icon={Keyboard} label="Mở chuột phím" colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleInputLock(false)} />
                <RibbonBtn icon={WifiOff} label="Chặn mạng" colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleInternet(true)} />
                <RibbonBtn icon={Globe} label="Mở mạng" colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleInternet(false)} />
                <RibbonBtn icon={ShieldAlert} label="Chặn Web & App" colorClass="text-rose-600 dark:text-rose-400" onClick={() => setWebAppPolicyOpen(true)} />
                <RibbonBtn icon={VolumeX} label="Tắt/Bật loa" colorClass="text-teal-700 dark:text-teal-400" onClick={handleMuteToggle} />
                <RibbonBtn icon={Rocket} label="Mở nhanh" colorClass="text-teal-700 dark:text-teal-400" onClick={() => setUrlModalOpen(true)} />
                <RibbonBtn icon={MessageSquare} label="Nhắn tin" colorClass="text-purple-700 dark:text-purple-400" onClick={() => setMsgModalOpen(true)} />
              </div>
              <div className="text-[10px] font-bold text-center text-teal-700 dark:text-teal-400">
                Điều khiển & Liên lạc
              </div>
            </div>

            {/* Group: Nguồn máy */}
            <div className="flex flex-col justify-between">
              <div className="flex items-start gap-0.5">
                <RibbonBtn icon={Zap} label="Bật máy (LAN)" colorClass="text-amber-600 dark:text-amber-400" onClick={() => setWolOpen(true)} />
                <RibbonBtn icon={Power} label="Tắt máy" colorClass="text-rose-600 dark:text-rose-400" onClick={() => handlePower(false)} />
                <RibbonBtn icon={RefreshCw} label="Khởi động lại" colorClass="text-rose-600 dark:text-rose-400" onClick={() => handlePower(true)} />
              </div>
              <div className="text-[10px] font-bold text-center text-rose-600 dark:text-rose-400">
                Nguồn máy
              </div>
            </div>
          </div>
        )}

        {ribbonTab === "learning" && (
          <div className="flex items-stretch gap-2 min-w-max">
            <div className="flex flex-col justify-between pr-2.5 border-r border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-0.5">
                <RibbonBtn icon={FileText} label="Soạn giáo án AI" colorClass="text-emerald-700 dark:text-emerald-400" onClick={() => setLessonAiOpen(true)} />
                <RibbonBtn icon={GraduationCap} label="Thi LAN trực tiếp" colorClass="text-emerald-700 dark:text-emerald-400" onClick={() => setExamModalTab("lan_exam")} />
                <RibbonBtn icon={FileSpreadsheet} label="Đề CV 7991" colorClass="text-emerald-700 dark:text-emerald-400" onClick={() => setExamModalTab("cv7991")} />
                <RibbonBtn icon={Library} label="Ngân hàng câu hỏi" colorClass="text-emerald-700 dark:text-emerald-400" onClick={() => setExamModalTab("bank")} />
              </div>
              <div className="text-[10px] font-bold text-center text-emerald-700 dark:text-emerald-400">
                Soạn giảng & Kiểm tra
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <div className="flex items-center gap-0.5">
                <RibbonBtn icon={Gamepad2} label="Trò chơi học tập" colorClass="text-indigo-700 dark:text-indigo-400" onClick={() => setGameHubOpen(true)} />
                <RibbonBtn icon={Dices} label="Gọi ngẫu nhiên" colorClass="text-indigo-700 dark:text-indigo-400" onClick={() => setPickerOpen(true)} />
              </div>
              <div className="text-[10px] font-bold text-center text-indigo-700 dark:text-indigo-400">
                Tương tác lớp học
              </div>
            </div>
          </div>
        )}

        {ribbonTab === "materials" && (
          <div className="flex items-stretch gap-2 min-w-max">
            <div className="flex flex-col justify-between pr-2.5 border-r border-slate-200 dark:border-slate-800">
              <div className="flex items-start gap-0.5">
                <RibbonBtn
                  icon={FolderPlus}
                  label="Tạo thư mục HS"
                  colorClass="text-emerald-700 dark:text-emerald-400"
                  onClick={handleCreateStudentFolders}
                />
                <RibbonBtn
                  icon={Upload}
                  label="Gửi → Tài liệu học"
                  colorClass="text-purple-700 dark:text-purple-400"
                  onClick={handleDistributeFile}
                />
                <RibbonBtn
                  icon={Download}
                  label="Thu ← Bài tập HS làm"
                  colorClass="text-purple-700 dark:text-purple-400"
                  onClick={() => {
                    setCollectModalOpen(true);
                    if (targetIds.length > 0) {
                      void handleCollectWork();
                    }
                  }}
                />
                <RibbonBtn
                  icon={FolderOpen}
                  label="Mở thư mục thu bài"
                  colorClass="text-blue-700 dark:text-blue-400"
                  onClick={handleOpenTeacherCollectFolder}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-purple-700 dark:text-purple-400">
                Tài liệu - Bài Tập (Desktop)
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <div className="flex items-center gap-0.5">
                <RibbonBtn icon={MessageSquare} label="Gửi thông báo" colorClass="text-blue-700 dark:text-blue-400" onClick={() => setMsgModalOpen(true)} />
                <RibbonBtn icon={Rocket} label="Mở Web/Ứng dụng" colorClass="text-blue-700 dark:text-blue-400" onClick={() => setUrlModalOpen(true)} />
              </div>
              <div className="text-[10px] font-bold text-center text-blue-700 dark:text-blue-400">
                Liên lạc nhanh
              </div>
            </div>
          </div>
        )}

        {ribbonTab === "system" && (
          <div className="flex items-stretch gap-2 min-w-max">
            <div className="flex flex-col justify-between pr-2.5 border-r border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-0.5">
                <RibbonBtn
                  icon={Settings}
                  label="Phòng máy"
                  colorClass="text-slate-700 dark:text-slate-200"
                  onClick={() => {
                    setSettingsTab("lab");
                    setSettingsOpen(true);
                  }}
                />
                <RibbonBtn
                  icon={Users}
                  label="Lớp học"
                  colorClass="text-pink-700 dark:text-pink-400"
                  onClick={() => {
                    setSettingsTab("classes");
                    setSettingsOpen(true);
                  }}
                />
                <RibbonBtn
                  icon={LayoutGrid}
                  label="Sơ đồ phòng"
                  colorClass="text-pink-700 dark:text-pink-400"
                  onClick={() => {
                    setSettingsTab("seatmap");
                    setSettingsOpen(true);
                  }}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-slate-600 dark:text-slate-400">
                Cấu hình phòng & lớp
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <div className="flex items-center gap-0.5">
                <RibbonBtn
                  icon={CloudDownload}
                  label="Cập nhật"
                  colorClass="text-blue-700 dark:text-blue-400"
                  onClick={() => {
                    setSettingsTab("update");
                    setSettingsOpen(true);
                  }}
                />
                <RibbonBtn
                  icon={KeyRound}
                  label="Bản quyền"
                  colorClass="text-rose-600 dark:text-rose-400"
                  onClick={() => setLicenseOpen(true)}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-rose-600 dark:text-rose-400">
                Phần mềm
              </div>
            </div>
          </div>
        )}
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

      {/* REAL-TIME DISCONNECT ALERT BANNER */}
      {disconnectAlert && (
        <div className="flex-shrink-0 bg-rose-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between gap-3 shadow-md">
          <span>{disconnectAlert}</span>
          <button
            type="button"
            onClick={() => setDisconnectAlert(null)}
            className="px-2.5 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-[11px]"
          >
            Đã biết
          </button>
        </div>
      )}

      {/* 4. MAIN MONITOR CANVAS WITH DONG SON DRUM + VIETNAM MAP WATERMARK */}
      <main className="relative flex-1 overflow-y-auto p-5 bg-white dark:bg-slate-950">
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
                  onZoom={(st) => void openStudentZoom(st)}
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

      {wolOpen && (
        <WakeOnLanModal
          onlineStudents={students}
          onNotify={showToast}
          onClose={() => setWolOpen(false)}
        />
      )}

      {/* UNIFIED SETTINGS MODAL WITH 4 TABS (Phòng máy, Lớp học, Sơ đồ phòng, Cập nhật & Bản quyền) */}
      {settingsOpen && (
        <div
          onClick={() => setSettingsOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[82vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-cyan-600 text-white flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Settings className="w-5 h-5" /> Cài đặt Lớp Học Tin
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4 Settings Sub-Tabs */}
            <div className="px-6 pt-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
              {[
                { id: "lab" as SettingsSubTab, label: "Phòng máy & Mật khẩu", icon: ShieldCheck },
                { id: "classes" as SettingsSubTab, label: "Lớp học", icon: Users },
                { id: "seatmap" as SettingsSubTab, label: "Sơ đồ phòng máy", icon: LayoutGrid },
                { id: "update" as SettingsSubTab, label: "Cập nhật & Tác giả", icon: CloudDownload },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSettingsTab(t.id)}
                    className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 transition-colors ${
                      settingsTab === t.id
                        ? "border-blue-600 text-blue-700 dark:text-cyan-400 bg-blue-50/60 dark:bg-blue-950/30"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {settingsTab === "lab" && (
                <>
                  <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs">
                      <div className="font-bold text-blue-800 dark:text-blue-200">
                        Vai trò hiện tại: MÁY GIÁO VIÊN (IP: {sysInfo.local_ip})
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                        Bấm nút bên cạnh để xác nhận máy này là Máy Giáo Viên và đồng bộ mật khẩu phòng máy.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmTeacherConfig}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Xác nhận là Máy Giáo Viên
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Tên phòng máy
                      </label>
                      <input
                        value={teacherName}
                        onChange={(e) => setTeacherName(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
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
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Mật khẩu phòng máy (máy HS nhập để kết nối)
                      </label>
                      <input
                        type="password"
                        value={passphrase}
                        onChange={(e) => setPassphrase(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Mật khẩu chuyển đổi (Học sinh → Giáo viên)
                      </label>
                      <input
                        type="password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Tốc độ trình chiếu (FPS)
                      </label>
                      <select
                        value={broadcastFps}
                        onChange={(e) => setBroadcastFps(Number(e.target.value))}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                      >
                        <option value={10}>10 FPS (Tiết kiệm băng thông)</option>
                        <option value={15}>15 FPS (Cân bằng)</option>
                        <option value={24}>24 FPS (Mượt cao)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Độ phân giải trình chiếu
                      </label>
                      <select
                        value={broadcastWidth}
                        onChange={(e) => setBroadcastWidth(Number(e.target.value))}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                      >
                        <option value={1024}>1024 px</option>
                        <option value={1280}>1280 px (HD)</option>
                        <option value={1600}>1600 px (Sắc nét)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={handleConfirmTeacherConfig}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                    >
                      Lưu & Áp dụng cấu hình
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenFirewall}
                      className="px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold"
                    >
                      Mở cổng Firewall LAN (TCP {port} / UDP 5601)
                    </button>
                  </div>
                </>
              )}

              {settingsTab === "classes" && (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      value={newClassInput}
                      onChange={(e) => setNewClassInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newClassInput.trim()) {
                          const c = newClassInput.trim();
                          if (!classes.includes(c)) setClasses((p) => [...p, c]);
                          setActiveClass(c);
                          setNewClassInput("");
                        }
                      }}
                      placeholder="Nhập tên lớp mới (VD: 6A3, 10A2...)"
                      className="flex-1 px-4 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const c = newClassInput.trim();
                        if (!c) return;
                        if (!classes.includes(c)) setClasses((p) => [...p, c]);
                        setActiveClass(c);
                        setNewClassInput("");
                      }}
                      className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> Thêm lớp
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    {classes.map((cls) => (
                      <div
                        key={cls}
                        onClick={() => {
                          setActiveClass(cls);
                          showToast(`Đã chuyển sang lớp ${cls}`);
                        }}
                        className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between ${
                          activeClass === cls
                            ? "border-pink-500 bg-pink-50 dark:bg-pink-950/30 ring-2 ring-pink-500/20"
                            : "border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm">Lớp {cls}</div>
                          <div className="text-[11px] text-slate-500">
                            {activeClass === cls ? "Đang chọn dạy" : "Bấm để chọn"}
                          </div>
                        </div>
                        {classes.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const next = classes.filter((x) => x !== cls);
                              setClasses(next);
                              if (activeClass === cls && next.length > 0) setActiveClass(next[0]);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {settingsTab === "seatmap" && (() => {
                const renderSeatSlot = (index: number, labelPrefix = "Vị trí") => {
                  const s = students[index];
                  if (s) {
                    return (
                      <button
                        key={`seat-${index}`}
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          void openStudentZoom(s);
                        }}
                        className="p-2.5 rounded-xl border bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 hover:border-blue-500 text-center space-y-0.5 transition-all"
                      >
                        <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 truncate">
                          {s.machine_name}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {s.student_name || "Trực tuyến"}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {s.ip.split(".").pop()}
                        </div>
                      </button>
                    );
                  }
                  return (
                    <div
                      key={`empty-${index}`}
                      className="p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 text-center space-y-0.5 opacity-70"
                    >
                      <div className="text-[11px] font-bold text-slate-500">
                        {labelPrefix} {index + 1}
                      </div>
                      <div className="text-[10px] text-slate-400">Trống</div>
                    </div>
                  );
                };

                const totalGridSeats = Math.max(1, seatRows * seatCols);
                const totalUSeats = Math.max(0, uLeft) + Math.max(0, uBottom) + Math.max(0, uRight);

                return (
                  <div className="space-y-4">
                    {/* Layout Mode Switcher + Dimensions */}
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSeatLayout("grid")}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                              seatLayout === "grid"
                                ? "bg-blue-600 text-white shadow-sm"
                                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            Kiểu Lưới (Hàng × Cột)
                          </button>
                          <button
                            type="button"
                            onClick={() => setSeatLayout("ushape")}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                              seatLayout === "ushape"
                                ? "bg-pink-600 text-white shadow-sm"
                                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            Kiểu Vòng cung chữ U (3 cạnh)
                          </button>
                        </div>
                        <span className="text-xs text-slate-500">
                          Lớp <strong>{activeClass}</strong> • Đã kết nối{" "}
                          <strong>{students.length}</strong> /{" "}
                          <strong>{seatLayout === "grid" ? totalGridSeats : totalUSeats}</strong> vị trí
                        </span>
                      </div>

                      {seatLayout === "grid" ? (
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <label className="flex items-center gap-2 font-semibold">
                            <span>Số hàng:</span>
                            <input
                              type="number"
                              min={1}
                              max={12}
                              value={seatRows}
                              onChange={(e) => setSeatRows(Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
                              className="w-16 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-center"
                            />
                          </label>
                          <label className="flex items-center gap-2 font-semibold">
                            <span>Số cột:</span>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={seatCols}
                              onChange={(e) => setSeatCols(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
                              className="w-16 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-center"
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <label className="flex items-center gap-2 font-semibold">
                            <span>Cạnh trái:</span>
                            <input
                              type="number"
                              min={0}
                              max={20}
                              value={uLeft}
                              onChange={(e) => setULeft(Math.min(20, Math.max(0, Number(e.target.value) || 0)))}
                              className="w-16 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-center"
                            />
                            <span>máy</span>
                          </label>
                          <label className="flex items-center gap-2 font-semibold">
                            <span>Cạnh đáy (giữa):</span>
                            <input
                              type="number"
                              min={0}
                              max={15}
                              value={uBottom}
                              onChange={(e) => setUBottom(Math.min(15, Math.max(0, Number(e.target.value) || 0)))}
                              className="w-16 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-center"
                            />
                            <span>máy</span>
                          </label>
                          <label className="flex items-center gap-2 font-semibold">
                            <span>Cạnh phải:</span>
                            <input
                              type="number"
                              min={0}
                              max={20}
                              value={uRight}
                              onChange={(e) => setURight(Math.min(20, Math.max(0, Number(e.target.value) || 0)))}
                              className="w-16 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-center"
                            />
                            <span>máy</span>
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Teacher Desk */}
                    <div className="p-2.5 rounded-2xl bg-blue-600 text-white text-center text-xs font-bold tracking-wide">
                      🖥️ BÀN GIÁO VIÊN — BẢNG / MÁY CHIẾU
                    </div>

                    {/* Grid Layout OR U-Shape Layout */}
                    {seatLayout === "grid" ? (
                      <div
                        className="grid gap-2.5"
                        style={{ gridTemplateColumns: `repeat(${seatCols}, minmax(0, 1fr))` }}
                      >
                        {Array.from({ length: totalGridSeats }, (_, idx) => renderSeatSlot(idx, "Máy"))}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-12 gap-3 items-start">
                          {/* Left Side Column */}
                          <div className="col-span-3 space-y-2">
                            <div className="text-[10px] font-bold text-center text-slate-400 uppercase">
                              Cạnh trái ({uLeft})
                            </div>
                            {Array.from({ length: uLeft }, (_, i) => renderSeatSlot(i, "Trái"))}
                          </div>

                          {/* Center Open Space */}
                          <div className="col-span-6 h-full min-h-[160px] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center p-4 text-xs text-slate-400">
                            <div className="font-bold text-slate-500 dark:text-slate-300">
                              Không gian trung tâm phòng máy
                            </div>
                            <div className="text-[11px] mt-1">
                              Bấm vào bất kỳ máy xanh nào để xem màn hình HD
                            </div>
                          </div>

                          {/* Right Side Column */}
                          <div className="col-span-3 space-y-2">
                            <div className="text-[10px] font-bold text-center text-slate-400 uppercase">
                              Cạnh phải ({uRight})
                            </div>
                            {Array.from({ length: uRight }, (_, i) =>
                              renderSeatSlot(uLeft + uBottom + i, "Phải")
                            )}
                          </div>
                        </div>

                        {/* Bottom Arc Row */}
                        {uBottom > 0 && (
                          <div className="space-y-1.5 pt-1">
                            <div className="text-[10px] font-bold text-center text-slate-400 uppercase">
                              Cạnh đáy vòng cung ({uBottom})
                            </div>
                            <div
                              className="grid gap-2.5"
                              style={{ gridTemplateColumns: `repeat(${uBottom}, minmax(0, 1fr))` }}
                            >
                              {Array.from({ length: uBottom }, (_, i) =>
                                renderSeatSlot(uLeft + i, "Đáy")
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {settingsTab === "update" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={checkingUpdate}
                      onClick={handleCheckOnlineUpdate}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <CloudDownload className="w-4 h-4" />
                      {checkingUpdate ? "Đang kiểm tra..." : "Kiểm tra bản mới (GitHub)"}
                    </button>
                    <button
                      type="button"
                      onClick={handleOfflineUpdate}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                    >
                      Cài từ tệp (.msi/.exe)
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleUpdateAllStudentsOnline()}
                      className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <CloudDownload className="w-4 h-4" />
                      Cập nhật tất cả máy học sinh từ máy chủ ({onlineCount} máy)
                    </button>
                    <button
                      type="button"
                      onClick={handlePushLanUpdate}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Đẩy tệp cập nhật cho {targetIds.length} máy HS qua LAN
                    </button>
                  </div>
                  {updateStatus && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                      {updateStatus}
                    </div>
                  )}
                  {studentUpdateLogs.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden text-xs">
                      <div className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 font-bold">
                        Tiến trình cập nhật từ máy chủ trên các máy học sinh ({studentUpdateLogs.length})
                      </div>
                      <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {studentUpdateLogs.map((item) => (
                          <div key={item.machine_name} className="px-3.5 py-2 flex items-center justify-between gap-3">
                            <span className="font-bold">{item.machine_name}</span>
                            <span className="text-slate-600 dark:text-slate-300 flex-1 truncate">
                              {item.message}
                            </span>
                            <span className="text-slate-400 font-mono text-[10px]">{item.time}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-700 to-cyan-600 text-white text-xs space-y-1.5">
                    <div className="font-bold text-sm">Lớp Học Tin v{sysInfo.version}</div>
                    <div>
                      Tác giả: <strong>Phạm Văn Thành (thanhpv)</strong> • SĐT/Zalo:{" "}
                      <strong>0962999920</strong>
                    </div>
                    <div>
                      Đơn vị công tác: <strong>Cty CP Mía Đường Lam Sơn</strong>
                    </div>
                    <div className="text-blue-100 pt-1">
                      © 2026 Phạm Văn Thành (thanhpv). Chia sẻ miễn phí cho mục đích giáo dục phi thương mại.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TÀI LIỆU - BÀI TẬP: Collect Work Modal */}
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
              <h3 className="font-bold text-sm flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-purple-600" /> Thu Bài tập / Bài thi từ Desktop Học sinh
              </h3>
              <button type="button" onClick={() => setCollectModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 bg-purple-50 dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-800/60 rounded-xl p-2.5 space-y-1">
              <div>
                • Lấy bài từ Desktop học sinh: <strong>Desktop\{collectFolder || "Bài tập HS làm"}</strong>
              </div>
              <div>
                • Tự động lưu về máy giáo viên: <strong>Desktop\Bài tập HS làm\&lt;Tên máy&gt;</strong> (tự tạo nếu chưa có)
              </div>
            </div>
            <div className="flex gap-2">
              <input
                value={collectFolder}
                onChange={(e) => setCollectFolder(e.target.value)}
                placeholder="Bài tập HS làm"
                className="flex-1 px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={handleCollectWork}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold whitespace-nowrap"
              >
                Thu từ {targetIds.length} máy
              </button>
              <button
                type="button"
                onClick={handleOpenTeacherCollectFolder}
                className="px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                title="Mở thư mục Bài tập HS làm trên Desktop giáo viên"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Mở thư mục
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
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${
                        item.files > 0
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-amber-500/10 text-amber-600"
                      }`}
                    >
                      {item.files > 0 ? `${item.files} tệp` : "Trống (0 tệp)"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* SHARP HD ZOOM & REMOTE CONTROL STUDENT MODAL */}
      {zoomStudent && (
        <div
          onClick={() => void closeStudentZoom()}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm flex items-center gap-2">
                  {zoomStudent.machine_name}
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[10px] font-bold">
                    {remoteControlOn
                      ? "🟢 Đang điều khiển (Full HD 1080p)"
                      : zoomHdFrame
                      ? "Full HD 1080p Sắc nét"
                      : "Đang tải Full HD..."}
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  {zoomStudent.student_name} • {zoomStudent.ip}
                  {remoteControlOn && " • Nhấn Shift+Esc để ngừng điều khiển"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggleRemoteControlMode()}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                    remoteControlOn
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  }`}
                >
                  <MousePointerClick className="w-3.5 h-3.5" />
                  {remoteControlOn ? "Tắt điều khiển" : "Bật điều khiển chuột & phím"}
                </button>
                {remoteControlOn && (
                  <div className="flex items-center gap-1">
                    {[
                      { label: "Ctrl+C", vks: [0x11, 0x43] },
                      { label: "Ctrl+V", vks: [0x11, 0x56] },
                      { label: "Alt+Tab", vks: [0x12, 0x09] },
                      { label: "Win", vks: [0x5b] },
                    ].map((sc) => (
                      <button
                        key={sc.label}
                        type="button"
                        onClick={() => sendRemoteInput({ kind: "key_combo", vks: sc.vks })}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-mono font-bold"
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const current = students.find((x) => x.id === zoomStudent.id);
                    const next = !(current?.input_locked ?? zoomStudent.input_locked);
                    void handleInputLock(next, [zoomStudent.id]);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800 text-xs font-bold flex items-center gap-1.5"
                >
                  <KeyboardOff className="w-3.5 h-3.5" />
                  {(students.find((x) => x.id === zoomStudent.id)?.input_locked ?? zoomStudent.input_locked)
                    ? "Mở chuột & phím"
                    : "Khóa chuột & phím"}
                </button>
                <button
                  type="button"
                  onClick={() => void closeStudentZoom()}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="aspect-video max-h-[78vh] w-full bg-slate-950 flex items-center justify-center select-none">
              {zoomHdFrame || zoomStudent.thumbnail_b64 ? (
                <img
                  ref={zoomImgRef}
                  draggable={false}
                  src={`data:image/jpeg;base64,${zoomHdFrame || zoomStudent.thumbnail_b64}`}
                  alt={zoomStudent.machine_name}
                  className="w-full h-full object-contain cursor-default"
                  onContextMenu={(e) => {
                    if (remoteControlOn) e.preventDefault();
                  }}
                  onMouseMove={(e) => {
                    if (!remoteControlOn) return;
                    const now = Date.now();
                    if (now - lastMoveSentRef.current < 45) return;
                    lastMoveSentRef.current = now;
                    const pos = getNormalizedMousePos(e);
                    if (pos) sendRemoteInput({ kind: "mouse_move", x: pos.x, y: pos.y });
                  }}
                  onMouseDown={(e) => {
                    if (!remoteControlOn) return;
                    e.preventDefault();
                    const pos = getNormalizedMousePos(e);
                    if (pos) {
                      sendRemoteInput({
                        kind: "mouse_down",
                        x: pos.x,
                        y: pos.y,
                        button: e.button,
                      });
                    }
                  }}
                  onMouseUp={(e) => {
                    if (!remoteControlOn) return;
                    e.preventDefault();
                    const pos = getNormalizedMousePos(e);
                    if (pos) {
                      sendRemoteInput({
                        kind: "mouse_up",
                        x: pos.x,
                        y: pos.y,
                        button: e.button,
                      });
                    }
                  }}
                  onWheel={(e) => {
                    if (!remoteControlOn) return;
                    e.preventDefault();
                    sendRemoteInput({
                      kind: "mouse_wheel",
                      delta: e.deltaY < 0 ? 120 : -120,
                    });
                  }}
                />
              ) : (
                <div className="text-slate-500 text-sm flex flex-col items-center gap-2">
                  <Monitor className="w-10 h-10 opacity-40" />
                  Đang nhận luồng hình ảnh HD từ {zoomStudent.machine_name}...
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

      {/* Web & App Policy Modal */}
      <WebAppPolicyModal
        open={webAppPolicyOpen}
        targetCount={targetIds.length}
        onClose={() => setWebAppPolicyOpen(false)}
        onApply={async (payload) => {
          if (targetIds.length === 0) {
            showToast("Chưa có máy học sinh trực tuyến nào!");
            return;
          }
          await sendClassroomCommand(targetIds, "web_app_policy", payload);
          if (payload.enabled) {
            showToast(
              `Đã áp dụng chặn ${payload.blocked_domains.length} web & ${payload.blocked_apps.length} phần mềm/game tới ${targetIds.length} máy`
            );
          } else {
            showToast(`Đã gỡ toàn bộ chặn Web & App cho ${targetIds.length} máy`);
          }
          setWebAppPolicyOpen(false);
        }}
      />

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
