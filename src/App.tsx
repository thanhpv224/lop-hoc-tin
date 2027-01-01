// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin v2.2.0 — Excel-Style Tabbed Ribbon, Setup Wizard, HD Zoom & Tray Agent
// Author: Phạm Văn Thành (thanhpv) — Zalo: 0962999920 — Cty CP Mía Đường Lam Sơn

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  AppWindow,
  Award,
  Bell,
  BellRing,
  Camera,
  Cast,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  CloudDownload,
  Dices,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  FolderPlus,
  Gamepad2,
  Globe,
  GraduationCap,
  HelpCircle,
  Inbox,
  Keyboard,
  KeyboardOff,
  KeyRound,
  LayoutGrid,
  Library,
  Link2,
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
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Square,
  Star,
  Sun,
  Trash2,
  Unlock,
  Upload,
  Users,
  VolumeX,
  WifiOff,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { AttendanceModal, type StudentCheckinEvent } from "./components/AttendanceModal";
import { ClassManagerModal } from "./components/ClassManagerModal";
import { ExamCv7991Modal } from "./components/ExamCv7991Modal";
import { GameHubModal } from "./components/GameHubModal";
import { GradebookModal } from "./components/GradebookModal";
import { HelpModal } from "./components/HelpModal";
import { LessonAiModal } from "./components/LessonAiModal";
import { LicenseModal } from "./components/LicenseModal";
import { Logo } from "./components/Logo";
import { MaintenanceModal } from "./components/MaintenanceModal";
import { QuickLaunchModal } from "./components/QuickLaunchModal";
import { RandomPickerModal } from "./components/RandomPickerModal";
import { SetupWizard } from "./components/SetupWizard";
import { StudentCard } from "./components/StudentCard";
import { StudentMode } from "./components/StudentMode";
import { StudentProcessModal } from "./components/StudentProcessModal";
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
  loadAppData,
  openLanFirewall,
  openTeacherCollectFolder,
  pickAndDistributeFile,
  pickAndInstallLocalUpdate,
  pickAndPushLanUpdate,
  saveAppConfig,
  saveAppData,
  saveStudentSnapshot,
  sendClassroomCommand,
  setStudentAutostart,
  startTeacherServer,
  stopTeacherServer,
  syncLicenseToStudents,
  toggleBroadcast,
  toggleStudentShowcase,
  type LicenseStatus,
} from "./lib/tauri";
import {
  DEFAULT_SHIFTS,
  loadLabClassStore,
  normalizeMachineKey,
  saveLabClassStore,
  type LabClassStore,
} from "./data/classStore";
import type { AppRole, CollectedWorkItem, StudentInfo, SystemInfo } from "./types";

type RibbonTab = "monitor" | "learning" | "system";
type SettingsSubTab = "lab" | "seatmap" | "update";

interface RibbonBtnProps {
  icon: React.FC<{ className?: string }>;
  label: string;
  description: string;
  colorClass: string;
  active?: boolean;
  onClick: () => void;
}

const RibbonBtn: React.FC<RibbonBtnProps> = ({
  icon: Icon,
  label,
  description,
  colorClass,
  active,
  onClick,
}) => {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);

  const clearTip = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setTipPos(null);
  };

  useEffect(() => () => clearTip(), []);

  const handleMouseEnter = () => {
    clearTip();
    timerRef.current = window.setTimeout(() => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      const tipWidth = 248;
      const left = Math.max(12, Math.min(rect.left + rect.width / 2 - tipWidth / 2, window.innerWidth - tipWidth - 12));
      const top = rect.bottom + 8;
      setTipPos({ left, top });
    }, 5000);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          clearTip();
          onClick();
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={clearTip}
        className={`flex-1 min-w-[42px] max-w-[76px] flex flex-col items-center justify-start gap-0.5 px-0.5 xl:px-1.5 py-1 rounded-lg transition-all text-center ${
          active
            ? "bg-blue-100 dark:bg-blue-900/60 ring-1 ring-blue-500/40"
            : "hover:bg-slate-100 dark:hover:bg-slate-800/80"
        }`}
      >
        <Icon className={`w-4 h-4 xl:w-[18px] xl:h-[18px] flex-shrink-0 ${colorClass}`} />
        <span className="text-[9.5px] xl:text-[10.5px] leading-[1.15] font-medium text-slate-700 dark:text-slate-200 line-clamp-2 w-full">
          {label}
        </span>
      </button>

      {tipPos && (
        <div
          style={{ left: tipPos.left, top: tipPos.top, width: 248 }}
          className="fixed z-[90] pointer-events-none rounded-xl bg-slate-900/95 dark:bg-slate-800 text-white px-3 py-2.5 shadow-2xl border border-slate-700/80 text-left"
        >
          <div className="text-[11.5px] font-bold text-cyan-300 mb-0.5">{label}</div>
          <div className="text-[11px] leading-relaxed text-slate-200">{description}</div>
        </div>
      )}
    </>
  );
};

export function App() {
  const [configLoaded, setConfigLoaded] = useState(false);
  const [setupDone, setSetupDone] = useState(true);
  const [role, setRole] = useState<AppRole>("teacher");
  const [dark, setDark] = useState(false);
  const [ribbonTab, setRibbonTab] = useState<RibbonTab>("monitor");
  const [sortBy, setSortBy] = useState<"machine" | "student">("machine");
  const [cardScale, setCardScale] = useState<number>(2);
  const [search, setSearch] = useState("");

  // Persistent Multi-Teacher, Classes, Shifts/Groups & Lab Usage Logs (LocalStorage + %APPDATA%)
  const [labStore, setLabStore] = useState<LabClassStore>(() => loadLabClassStore());
  const labStoreHydratedRef = useRef(false);
  const [classManagerOpen, setClassManagerOpen] = useState(false);
  const [classManagerTab, setClassManagerTab] = useState<
    "classes" | "attendance" | "teachers" | "backup"
  >("classes");
  const [showcaseStudentId, setShowcaseStudentId] = useState<string | null>(null);

  // Hydrate persistent %APPDATA% store on startup so data survives WebView2 cache resets
  useEffect(() => {
    void (async () => {
      const disk = await loadAppData<LabClassStore>("lab_classes");
      if (disk && Array.isArray(disk.classes) && disk.classes.length > 0 && Array.isArray(disk.teachers)) {
        setLabStore(disk);
        saveLabClassStore(disk);
      }
      labStoreHydratedRef.current = true;
    })();
  }, []);

  useEffect(() => {
    saveLabClassStore(labStore);
    if (labStoreHydratedRef.current) {
      void saveAppData("lab_classes", labStore);
    }
  }, [labStore]);

  const activeClassObj = useMemo(
    () =>
      labStore.classes.find((c) => c.id === labStore.activeClassId) || labStore.classes[0],
    [labStore.classes, labStore.activeClassId]
  );
  const activeTeacherObj = useMemo(
    () =>
      labStore.teachers.find((t) => t.id === labStore.activeTeacherId) || labStore.teachers[0],
    [labStore.teachers, labStore.activeTeacherId]
  );
  const activeClass = activeClassObj?.name || "6A1";
  const activeShift = labStore.activeShift || "Cả lớp";
  const activeClassFolderLabel =
    activeShift === "Cả lớp" ? `Lop_${activeClass}` : `Lop_${activeClass} - ${activeShift}`;

  // SeatMap (inside Settings tab)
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
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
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
  const [msgTargetStudent, setMsgTargetStudent] = useState<StudentInfo | null>(null);
  const [msgText, setMsgText] = useState("");
  const [urlModalOpen, setUrlModalOpen] = useState(false);
  const [collectModalOpen, setCollectModalOpen] = useState(false);
  const [collectFolder, setCollectFolder] = useState("Bài tập HS làm");
  const [collectedList, setCollectedList] = useState<CollectedWorkItem[]>([]);

  // Practice Timer, Pinned Links, Star Awards & Student Inbox
  const [timerModalOpen, setTimerModalOpen] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState(15);
  const [timerTaskTitle, setTimerTaskTitle] = useState("Thực hành trên máy tính");
  const [pinLinkTitle, setPinLinkTitle] = useState("");
  const [pinLinkUrl, setPinLinkUrl] = useState("");
  const [pinnedLinksList, setPinnedLinksList] = useState<Array<{ title: string; url: string }>>([
    { title: "Scratch Online", url: "https://scratch.mit.edu" },
    { title: "OLM.vn", url: "https://olm.vn" },
    { title: "Luyện gõ 10 ngón", url: "https://www.typingclub.com" },
  ]);
  const [starModalOpen, setStarModalOpen] = useState(false);
  const [starReason, setStarReason] = useState("Hoàn thành bài thực hành rất tốt!");
  const [inboxOpen, setInboxOpen] = useState(false);
  const [unreadInbox, setUnreadInbox] = useState(0);
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const [gradebookOpen, setGradebookOpen] = useState(false);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);
  const [processStudent, setProcessStudent] = useState<StudentInfo | null>(null);
  const [checkinActive, setCheckinActive] = useState(false);
  const [liveCheckins, setLiveCheckins] = useState<StudentCheckinEvent[]>([]);
  const [studentInbox, setStudentInbox] = useState<
    Array<{
      id: string;
      kind: "chat" | "issue";
      client_id: string;
      machine_name: string;
      student_name: string;
      text: string;
      time: string;
    }>
  >([]);
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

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
    let unsubLicSync: (() => void) | undefined;
    let unsubStudentChat: (() => void) | undefined;
    let unsubStudentIssue: (() => void) | undefined;
    let unsubCheckin: (() => void) | undefined;
    let unsubExamGrade: (() => void) | undefined;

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
        if (item.files > 0) {
          setLabStore((prev) => {
            const cls = prev.classes.find((c) => c.id === prev.activeClassId)?.name || "";
            return {
              ...prev,
              gradeEntries: [
                {
                  id: `wk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                  date: new Date().toISOString().slice(0, 10),
                  className: cls,
                  machineName: item.machine_name,
                  studentName: item.student_name || item.machine_name,
                  kind: "work",
                  value: item.files,
                  label: `Nộp ${item.files} tệp`,
                },
                ...(prev.gradeEntries || []),
              ],
            };
          });
        }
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

      unsubLicSync = await listenEvent<{ machine_name: string; licensee: string }>(
        "student-license-synced",
        (ev) => {
          showToast(`✓ Đã kích hoạt bản quyền cho ${ev.machine_name} theo Máy Giáo Viên`);
        }
      );

      unsubStudentChat = await listenEvent<{
        client_id: string;
        machine_name: string;
        student_name: string;
        text: string;
        time: string;
      }>("student-chat-received", (ev) => {
        setStudentInbox((prev) => [
          {
            id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            kind: "chat",
            ...ev,
          },
          ...prev,
        ]);
        setUnreadInbox((n) => n + 1);
        showToast(`💬 ${ev.machine_name}: ${ev.text}`);
      });

      unsubStudentIssue = await listenEvent<{
        client_id: string;
        machine_name: string;
        student_name: string;
        category: string;
        detail: string;
        time: string;
      }>("student-issue-reported", (ev) => {
        const msg = `${ev.category}${ev.detail ? ` — ${ev.detail}` : ""}`;
        setStudentInbox((prev) => [
          {
            id: `issue_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            kind: "issue",
            client_id: ev.client_id,
            machine_name: ev.machine_name,
            student_name: ev.student_name,
            text: msg,
            time: ev.time,
          },
          ...prev,
        ]);
        setUnreadInbox((n) => n + 1);
        playAlertBeep();
        // Auto-log hardware issues into Maintenance Tracker (skip exam anti-cheat alerts)
        if (!ev.category.includes("phòng thi")) {
          setLabStore((prev) => ({
            ...prev,
            maintenanceTickets: [
              {
                id: `mt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                date: new Date().toISOString().slice(0, 10),
                time: ev.time,
                machineName: ev.machine_name,
                studentName: ev.student_name || ev.machine_name,
                category: ev.category,
                detail: ev.detail,
                status: "pending",
              },
              ...(prev.maintenanceTickets || []),
            ],
          }));
        }
        showToast(`⚠️ BÁO LỖI MÁY từ ${ev.machine_name}: ${ev.category}`);
      });

      unsubExamGrade = await listenEvent<{
        machine_name: string;
        student_name?: string;
        score10: number;
      }>("exam-submitted", (sub) => {
        setLabStore((prev) => {
          const cls = prev.classes.find((c) => c.id === prev.activeClassId)?.name || "";
          return {
            ...prev,
            gradeEntries: [
              {
                id: `ex_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                date: new Date().toISOString().slice(0, 10),
                className: cls,
                machineName: sub.machine_name,
                studentName: sub.student_name || sub.machine_name,
                kind: "exam",
                value: Number(sub.score10) || 0,
                label: "Thi LAN",
              },
              ...(prev.gradeEntries || []),
            ],
          };
        });
      });

      unsubCheckin = await listenEvent<StudentCheckinEvent>("student-checked-in", (ev) => {
        setLiveCheckins((prev) => {
          const rest = prev.filter((x) => x.machine_name !== ev.machine_name);
          return [ev, ...rest];
        });
        showToast(`✓ ${ev.machine_name} (${ev.student_name || "HS"}) đã điểm danh có mặt!`);
      });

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
      unsubLicSync?.();
      unsubStudentChat?.();
      unsubStudentIssue?.();
      unsubCheckin?.();
      unsubExamGrade?.();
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

  // Map connected PCs to assigned student names for the active Class & Shift
  const enrichedStudents = useMemo(() => {
    if (!activeClassObj || activeClassObj.students.length === 0) return students;
    const byMachine = new Map<string, string[]>();
    for (const stu of activeClassObj.students) {
      if (activeShift !== "Cả lớp" && stu.shift !== activeShift && stu.shift !== "Cả lớp") {
        continue;
      }
      const key = normalizeMachineKey(stu.machineName);
      if (!key) continue;
      const arr = byMachine.get(key) || [];
      arr.push(stu.name);
      byMachine.set(key, arr);
    }
    return students.map((s) => {
      const assigned = byMachine.get(normalizeMachineKey(s.machine_name));
      if (assigned && assigned.length > 0) {
        return { ...s, student_name: assigned.join(" & ") };
      }
      return s;
    });
  }, [students, activeClassObj, activeShift]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? enrichedStudents.filter(
          (s) =>
            s.machine_name.toLowerCase().includes(q) ||
            s.student_name.toLowerCase().includes(q) ||
            s.ip.includes(q)
        )
      : [...enrichedStudents];

    list.sort((a, b) =>
      sortBy === "student"
        ? (a.student_name || a.machine_name).localeCompare(b.student_name || b.machine_name, "vi")
        : a.machine_name.localeCompare(b.machine_name, "vi")
    );
    return list;
  }, [enrichedStudents, search, sortBy]);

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
    if (showcaseStudentId) {
      await toggleStudentShowcase(null);
      setShowcaseStudentId(null);
    }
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

  const handleToggleShowcase = async (student?: StudentInfo) => {
    if (showcaseStudentId && (!student || showcaseStudentId === student.id)) {
      await toggleStudentShowcase(null);
      setShowcaseStudentId(null);
      setStudents(await getStudents());
      showToast("Đã dừng chiếu màn hình học sinh mẫu.");
      return;
    }
    const target = student ?? students.find((s) => targetIds.includes(s.id));
    if (!target) {
      showToast("Hãy chọn 1 máy học sinh để chiếu màn hình lên cả lớp!");
      return;
    }
    try {
      const on = await toggleStudentShowcase(target.id);
      setShowcaseStudentId(on ? target.id : null);
      setSysInfo((prev) => ({ ...prev, broadcasting: false }));
      setStudents(await getStudents());
      showToast(
        on
          ? `Đang chiếu màn hình ${target.machine_name} lên toàn bộ phòng máy!`
          : "Đã dừng chiếu màn hình học sinh."
      );
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleTakeSnapshot = async (student: StudentInfo, b64?: string | null) => {
    const imgData = b64 || student.thumbnail_b64;
    if (!imgData) {
      showToast("Chưa có khung hình nào để chụp ảnh minh chứng!");
      return;
    }
    try {
      const savedPath = await saveStudentSnapshot(
        activeClassFolderLabel,
        student.machine_name,
        imgData
      );
      showToast(`📸 Đã lưu ảnh minh chứng: ${savedPath}`);
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleCleanupApps = async () => {
    if (targetIds.length === 0) {
      showToast("Chưa có máy học sinh trực tuyến nào!");
      return;
    }
    if (
      !window.confirm(
        `Đóng toàn bộ ứng dụng thực hành (Word, Excel, Paint, Chrome, Scratch...) trên ${targetIds.length} máy học sinh để dọn dẹp cuối tiết?`
      )
    ) {
      return;
    }
    await sendClassroomCommand(targetIds, "cleanup_apps", {});
    showToast(`Đã gửi lệnh dọn dẹp ứng dụng tới ${targetIds.length} máy học sinh!`);
  };

  const handleSendMessage = async () => {
    if (!msgText.trim()) return;
    const ids = msgTargetStudent ? [msgTargetStudent.id] : targetIds;
    await sendClassroomCommand(ids, "message", { text: msgText.trim() });
    showToast(
      msgTargetStudent
        ? `Đã gửi tin nhắn tới ${msgTargetStudent.machine_name}`
        : `Đã gửi tin nhắn tới ${ids.length} máy`
    );
    setMsgText("");
    setMsgTargetStudent(null);
    setMsgModalOpen(false);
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
    const sent = await collectWork(targetIds, folder, activeClassFolderLabel);
    showToast(
      `Đang thu bài từ ${sent} máy về Desktop\\Bài tập HS làm\\${activeClassFolderLabel}...`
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

  const handleSyncLicenseToStudents = async () => {
    if (targetIds.length === 0) {
      showToast("Chưa có máy học sinh trực tuyến nào để kích hoạt!");
      return;
    }
    try {
      const sent = await syncLicenseToStudents(targetIds);
      showToast(`Đã gửi bản quyền từ Máy Giáo Viên tới ${sent} máy học sinh!`);
    } catch (err) {
      showToast(String(err));
      setLicenseOpen(true);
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

  const switchToStudentRole = async () => {
    if (
      !window.confirm(
        "Chuyển máy này sang chế độ Máy Học Sinh?\n\nMáy chủ Giáo viên trên máy này sẽ dừng lại. Để quay về chế độ Giáo viên sau này, cần nhập Mật khẩu chuyển đổi."
      )
    ) {
      return;
    }
    await stopTeacherServer();
    setSysInfo((prev) => ({ ...prev, server_running: false }));
    setRole("student");
    setSetupDone(true);
    await persistConfig({ setup_done: true, role: "student" });
    try {
      await setStudentAutostart(true);
    } catch {
      // ignore if not elevated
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
              { id: "learning" as RibbonTab, label: "Học tập & Tài liệu" },
              { id: "system" as RibbonTab, label: "Hệ thống & Cài đặt" },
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
              onClick={() => setHelpOpen(true)}
              className="px-2.5 py-1.5 rounded-t-lg border-b-2 border-transparent text-blue-700 dark:text-cyan-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" /> Trợ giúp (F1)
            </button>

            <button
              type="button"
              onClick={() => {
                setInboxOpen(true);
                setUnreadInbox(0);
              }}
              title={
                unreadInbox > 0
                  ? `Có ${unreadInbox} thông báo / câu hỏi mới từ học sinh — Bấm để xem và trả lời`
                  : `Hộp thư Hỏi đáp & Báo lỗi máy từ học sinh (${studentInbox.length} tin)`
              }
              className={`relative ml-1 mb-0.5 px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[11px] font-bold transition-all ${
                unreadInbox > 0
                  ? "bg-rose-600 text-white shadow-md shadow-rose-500/40 animate-pulse ring-2 ring-rose-300 dark:ring-rose-800"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
              }`}
            >
              {unreadInbox > 0 ? (
                <BellRing className="w-3.5 h-3.5 animate-bounce" />
              ) : (
                <Bell className="w-3.5 h-3.5" />
              )}
              <span>{unreadInbox > 0 ? `${unreadInbox} tin mới` : `Hộp thư (${studentInbox.length})`}</span>
              {unreadInbox > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-90" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
                </span>
              )}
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

      {/* 2. SMART RESPONSIVE EXCEL-STYLE RIBBON CONTENT */}
      <div className="flex-shrink-0 bg-slate-50/90 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-2 py-1 overflow-x-auto">
        {ribbonTab === "monitor" && (
          <div className="flex items-stretch gap-1 xl:gap-1.5 w-full min-w-[920px]">
            {/* Group: Giám sát (7 buttons) */}
            <div
              style={{ flexGrow: 7, flexBasis: 0 }}
              className="min-w-0 flex flex-col justify-between pr-1 xl:pr-1.5 border-r border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-start gap-0.5 w-full">
                <RibbonBtn
                  icon={Eye}
                  label="Giám sát"
                  description="Theo dõi trực tiếp màn hình thu nhỏ của tất cả máy học sinh đang kết nối trong phòng máy."
                  colorClass="text-blue-700 dark:text-blue-400"
                  active={true}
                  onClick={() => showToast("Đang giám sát trực tiếp toàn phòng máy")}
                />
                <RibbonBtn
                  icon={Cast}
                  label={sysInfo.broadcasting ? "Dừng chiếu" : "Trình chiếu"}
                  description="Phát trực tiếp màn hình máy giáo viên lên toàn bộ (hoặc các máy đang chọn) của học sinh để giảng bài."
                  colorClass={sysInfo.broadcasting ? "text-rose-600" : "text-blue-700 dark:text-blue-400"}
                  active={sysInfo.broadcasting}
                  onClick={handleBroadcast}
                />
                <RibbonBtn
                  icon={MonitorPlay}
                  label={showcaseStudentId ? "Dừng chiếu HS" : "Chiếu máy HS"}
                  description="Chiếu màn hình Full HD của 1 học sinh làm bài mẫu lên toàn bộ các máy còn lại trong phòng để cả lớp quan sát."
                  colorClass={showcaseStudentId ? "text-rose-600" : "text-indigo-700 dark:text-indigo-400"}
                  active={Boolean(showcaseStudentId)}
                  onClick={() => void handleToggleShowcase()}
                />
                <RibbonBtn
                  icon={MonitorPlay}
                  label="Xem HD máy HS"
                  description="Phóng to màn hình 1 máy học sinh ở độ phân giải Full HD sắc nét để quan sát chi tiết thao tác."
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
                  description="Điều khiển trực tiếp chuột và bàn phím máy học sinh từ xa với hình ảnh Full HD sắc nét."
                  colorClass="text-blue-700 dark:text-blue-400"
                  onClick={() => {
                    const first = students.find((s) => targetIds.includes(s.id));
                    if (first) void openStudentZoom(first, true);
                    else showToast("Hãy chọn 1 máy học sinh để điều khiển chuột & bàn phím!");
                  }}
                />
                <RibbonBtn
                  icon={AppWindow}
                  label="Ứng dụng HS"
                  description="Xem toàn bộ ứng dụng và tiến trình đang chạy trên máy học sinh được chọn, hỗ trợ tắt từ xa từng ứng dụng."
                  colorClass="text-indigo-700 dark:text-indigo-400"
                  onClick={() => {
                    const first = enrichedStudents.find((s) => targetIds.includes(s.id));
                    if (first) setProcessStudent(first);
                    else showToast("Hãy chọn 1 máy học sinh để xem các ứng dụng đang chạy!");
                  }}
                />
                <RibbonBtn
                  icon={ClipboardCheck}
                  label="Điểm danh"
                  description="Điểm danh tự động theo mạng LAN hoặc gửi phiếu điểm danh trực tiếp lên màn hình máy học sinh và lưu Sổ phòng máy."
                  colorClass="text-emerald-700 dark:text-emerald-400"
                  active={checkinActive}
                  onClick={() => setAttendanceOpen(true)}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-blue-700 dark:text-blue-400">
                Giám sát
              </div>
            </div>

            {/* Group: Điều khiển (11 buttons) */}
            <div
              style={{ flexGrow: 11, flexBasis: 0 }}
              className="min-w-0 flex flex-col justify-between pr-1 xl:pr-1.5 border-r border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-start gap-0.5 w-full">
                <RibbonBtn icon={Lock} label="Khóa máy" description="Phủ màn hình chờ và khóa thao tác trên các máy học sinh đang chọn (hoặc toàn phòng máy)." colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleLock(true)} />
                <RibbonBtn icon={Unlock} label="Mở khóa" description="Tắt màn hình khóa để học sinh tiếp tục thực hành bình thường." colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleLock(false)} />
                <RibbonBtn icon={KeyboardOff} label="Khóa chuột phím" description="Đóng băng chuột & bàn phím nhưng vẫn giữ nguyên màn hình bài học để học sinh tập trung nghe giảng." colorClass="text-orange-600 dark:text-orange-400" onClick={() => handleInputLock(true)} />
                <RibbonBtn icon={Keyboard} label="Mở chuột phím" description="Mở lại chuột và bàn phím cho các máy học sinh đang bị khóa thao tác." colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleInputLock(false)} />
                <RibbonBtn icon={WifiOff} label="Chặn mạng" description="Ngắt truy cập Internet ra ngoài trên máy học sinh nhưng vẫn giữ nguyên kết nối mạng LAN phòng máy." colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleInternet(true)} />
                <RibbonBtn icon={Globe} label="Mở mạng" description="Khôi phục kết nối Internet bình thường cho các máy học sinh." colorClass="text-teal-700 dark:text-teal-400" onClick={() => handleInternet(false)} />
                <RibbonBtn icon={ShieldAlert} label="Chặn Web & App" description="Quản lý danh sách trang web (mạng xã hội, game online) và phần mềm/game bị chặn hoặc được phép dùng." colorClass="text-rose-600 dark:text-rose-400" onClick={() => setWebAppPolicyOpen(true)} />
                <RibbonBtn icon={VolumeX} label="Tắt/Bật loa" description="Tắt hoặc bật nhanh âm thanh loa trên các máy học sinh đang chọn." colorClass="text-teal-700 dark:text-teal-400" onClick={handleMuteToggle} />
                <RibbonBtn icon={Rocket} label="Mở nhanh" description="Mở đồng loạt một đường link trang web học tập hoặc ứng dụng trên máy học sinh." colorClass="text-teal-700 dark:text-teal-400" onClick={() => setUrlModalOpen(true)} />
                <RibbonBtn icon={Trash2} label="Dọn ứng dụng" description="Đóng nhanh toàn bộ ứng dụng học sinh đang mở (Word, Excel, Paint, Chrome, Scratch...) để dọn phòng máy cuối tiết." colorClass="text-slate-600 dark:text-slate-300" onClick={() => void handleCleanupApps()} />
                <RibbonBtn icon={MessageSquare} label="Nhắn tin" description="Gửi thông báo hoặc yêu cầu bài tập hiện nổi ngay trên màn hình máy học sinh." colorClass="text-purple-700 dark:text-purple-400" onClick={() => { setMsgTargetStudent(null); setMsgModalOpen(true); }} />
              </div>
              <div className="text-[10px] font-bold text-center text-teal-700 dark:text-teal-400">
                Điều khiển & Liên lạc
              </div>
            </div>

            {/* Group: Nguồn máy (3 buttons) */}
            <div
              style={{ flexGrow: 3, flexBasis: 0 }}
              className="min-w-0 flex flex-col justify-between"
            >
              <div className="flex items-start gap-0.5 w-full">
                <RibbonBtn icon={Zap} label="Bật máy (LAN)" description="Khởi động từ xa các máy học sinh đang tắt qua dây mạng LAN (Wake-on-LAN)." colorClass="text-amber-600 dark:text-amber-400" onClick={() => setWolOpen(true)} />
                <RibbonBtn icon={Power} label="Tắt máy" description="Tắt nguồn hàng loạt các máy học sinh đang chọn khi kết thúc buổi học." colorClass="text-rose-600 dark:text-rose-400" onClick={() => handlePower(false)} />
                <RibbonBtn icon={RefreshCw} label="Khởi động lại" description="Khởi động lại từ xa các máy học sinh đang chọn." colorClass="text-rose-600 dark:text-rose-400" onClick={() => handlePower(true)} />
              </div>
              <div className="text-[10px] font-bold text-center text-rose-600 dark:text-rose-400">
                Nguồn máy
              </div>
            </div>
          </div>
        )}

        {ribbonTab === "learning" && (
          <div className="flex items-stretch gap-1.5 w-full max-w-[1200px] min-w-[700px]">
            <div
              style={{ flexGrow: 5, flexBasis: 0 }}
              className="min-w-0 flex flex-col justify-between pr-1.5 border-r border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-start gap-0.5 w-full">
                <RibbonBtn icon={FileText} label="Soạn giáo án AI" description="Dùng Gemini AI soạn giáo án chuẩn Công văn 5512 và xuất thẳng tệp Word (.docx) hoặc PowerPoint (.pptx)." colorClass="text-emerald-700 dark:text-emerald-400" onClick={() => setLessonAiOpen(true)} />
                <RibbonBtn icon={GraduationCap} label="Thi LAN trực tiếp" description="Phát đề trắc nghiệm trực tiếp tới máy học sinh qua mạng LAN và chấm điểm tự động theo thời gian thực." colorClass="text-emerald-700 dark:text-emerald-400" onClick={() => setExamModalTab("lan_exam")} />
                <RibbonBtn icon={FileSpreadsheet} label="Đề CV 7991" description="Tạo đề kiểm tra định kỳ kèm Ma trận đặc tả và Đáp án chuẩn Công văn 7991, xuất tệp Word (.docx)." colorClass="text-emerald-700 dark:text-emerald-400" onClick={() => setExamModalTab("cv7991")} />
                <RibbonBtn icon={Library} label="Ngân hàng câu hỏi" description="Xem, thêm, sửa câu hỏi trắc nghiệm/tự luận hoặc dùng AI tạo nhanh câu hỏi theo chủ đề." colorClass="text-emerald-700 dark:text-emerald-400" onClick={() => setExamModalTab("bank")} />
                <RibbonBtn icon={Award} label="Bảng điểm lớp" description="Tổng hợp tự động chuyên cần, điểm Thi LAN, sao khen thưởng và bài thực hành đã nộp — xuất Excel cho SMAS/VnEdu." colorClass="text-teal-700 dark:text-teal-400" onClick={() => setGradebookOpen(true)} />
              </div>
              <div className="text-[10px] font-bold text-center text-emerald-700 dark:text-emerald-400">
                Soạn giảng & Kiểm tra
              </div>
            </div>

            <div
              style={{ flexGrow: 5, flexBasis: 0 }}
              className="min-w-0 flex flex-col justify-between pr-1.5 border-r border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-start gap-0.5 w-full">
                <RibbonBtn icon={Gamepad2} label="Trò chơi học tập" description="Tổ chức trò chơi đố vui Tin học trực tiếp trên mạng LAN với bảng xếp hạng điểm theo thời gian thực." colorClass="text-indigo-700 dark:text-indigo-400" onClick={() => setGameHubOpen(true)} />
                <RibbonBtn icon={Dices} label="Gọi ngẫu nhiên" description="Quay số chọn ngẫu nhiên 1 học sinh đang trực tuyến trong lớp để trả lời câu hỏi hoặc lên bảng." colorClass="text-indigo-700 dark:text-indigo-400" onClick={() => setPickerOpen(true)} />
                <RibbonBtn icon={Clock} label="Giờ & Ghim link" description="Đặt đồng hồ đếm ngược bài thực hành và ghim nhanh các liên kết học tập lên Bàn học số của học sinh." colorClass="text-blue-700 dark:text-blue-400" onClick={() => setTimerModalOpen(true)} />
                <RibbonBtn icon={Star} label="Tặng sao HS" description="Tặng sao khen thưởng kèm lời chúc mừng nổi bật trên màn hình máy học sinh làm bài nhanh/tốt." colorClass="text-amber-500 dark:text-amber-400" onClick={() => setStarModalOpen(true)} />
                <RibbonBtn
                  icon={Inbox}
                  label={unreadInbox > 0 ? `Hộp thư (${unreadInbox})` : "Hộp thư HS"}
                  description="Xem câu hỏi chat riêng và báo cáo sự cố phần cứng từ máy học sinh, đồng thời trả lời riêng từng máy."
                  colorClass={unreadInbox > 0 ? "text-rose-600" : "text-indigo-700 dark:text-indigo-400"}
                  active={unreadInbox > 0}
                  onClick={() => {
                    setInboxOpen(true);
                    setUnreadInbox(0);
                  }}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-indigo-700 dark:text-indigo-400">
                Tương tác lớp học
              </div>
            </div>

            <div
              style={{ flexGrow: 4, flexBasis: 0 }}
              className="min-w-0 flex flex-col justify-between"
            >
              <div className="flex items-start gap-0.5 w-full">
                <RibbonBtn
                  icon={FolderPlus}
                  label="Tạo thư mục HS"
                  description="Tạo đồng loạt 2 thư mục 'Tài liệu học' và 'Bài tập HS làm' trên Desktop các máy học sinh."
                  colorClass="text-emerald-700 dark:text-emerald-400"
                  onClick={handleCreateStudentFolders}
                />
                <RibbonBtn
                  icon={Upload}
                  label="Gửi → Tài liệu học"
                  description="Chọn tệp bài giảng hoặc bài tập mẫu để gửi trực tiếp vào Desktop\\Tài liệu học của học sinh."
                  colorClass="text-purple-700 dark:text-purple-400"
                  onClick={handleDistributeFile}
                />
                <RibbonBtn
                  icon={Download}
                  label="Thu ← Bài tập HS làm"
                  description="Tự động thu toàn bộ bài trong Desktop\\Bài tập HS làm của học sinh về Desktop máy giáo viên theo từng lớp và ca."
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
                  description="Mở nhanh thư mục Desktop\\Bài tập HS làm trên máy giáo viên bằng Windows Explorer."
                  colorClass="text-blue-700 dark:text-blue-400"
                  onClick={handleOpenTeacherCollectFolder}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-purple-700 dark:text-purple-400">
                Tài liệu - Bài Tập (Desktop)
              </div>
            </div>
          </div>
        )}

        {ribbonTab === "system" && (
          <div className="flex items-stretch gap-2 w-full max-w-[820px] min-w-[540px]">
            <div
              style={{ flexGrow: 6, flexBasis: 0 }}
              className="min-w-0 flex flex-col justify-between pr-2 border-r border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-start gap-0.5 w-full">
                <RibbonBtn
                  icon={Settings}
                  label="Phòng máy"
                  description="Cấu hình cổng kết nối LAN, mật khẩu phòng máy, mật khẩu chuyển đổi và xác nhận Máy Giáo Viên."
                  colorClass="text-slate-700 dark:text-slate-200"
                  onClick={() => {
                    setSettingsTab("lab");
                    setSettingsOpen(true);
                  }}
                />
                <RibbonBtn
                  icon={Users}
                  label="Lớp học & Ca"
                  description="Quản lý danh sách lớp, nhiều giáo viên dùng chung phòng, nhập Excel, xếp máy và chia ca/nhóm thực hành."
                  colorClass="text-pink-700 dark:text-pink-400"
                  onClick={() => {
                    setClassManagerTab("classes");
                    setClassManagerOpen(true);
                  }}
                />
                <RibbonBtn
                  icon={LayoutGrid}
                  label="Sơ đồ phòng"
                  description="Thiết lập bố cục sơ đồ chỗ ngồi phòng máy theo dạng Lưới (Hàng × Cột) hoặc Vòng cung chữ U."
                  colorClass="text-pink-700 dark:text-pink-400"
                  onClick={() => {
                    setSettingsTab("seatmap");
                    setSettingsOpen(true);
                  }}
                />
                <RibbonBtn
                  icon={ShieldCheck}
                  label="Mở Firewall"
                  description="Tự động mở cổng TCP/UDP trên tường lửa Windows để các máy học sinh tìm thấy và kết nối vào Máy Giáo Viên."
                  colorClass="text-teal-700 dark:text-teal-400"
                  onClick={handleOpenFirewall}
                />
                <RibbonBtn
                  icon={Wrench}
                  label={
                    (labStore.maintenanceTickets || []).filter((t) => t.status === "pending").length > 0
                      ? `Bảo trì (${(labStore.maintenanceTickets || []).filter((t) => t.status === "pending").length})`
                      : "Bảo trì máy"
                  }
                  description="Theo dõi các máy tính bị báo lỗi phần cứng (chuột, phím, mạng...) và đánh dấu đã sửa chữa, xuất báo cáo Excel."
                  colorClass="text-amber-600 dark:text-amber-400"
                  onClick={() => setMaintenanceOpen(true)}
                />
                <RibbonBtn
                  icon={Monitor}
                  label="Chuyển Máy HS"
                  description="Chuyển đổi máy tính này từ chế độ Máy Giáo Viên sang phần mềm Máy Học Sinh (tự kích hoạt chạy cùng Windows)."
                  colorClass="text-indigo-700 dark:text-indigo-400"
                  onClick={() => void switchToStudentRole()}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-slate-600 dark:text-slate-400">
                Cài đặt phòng & lớp
              </div>
            </div>

            <div
              style={{ flexGrow: 3, flexBasis: 0 }}
              className="min-w-0 flex flex-col justify-between"
            >
              <div className="flex items-start gap-0.5 w-full">
                <RibbonBtn
                  icon={CloudDownload}
                  label="Cập nhật"
                  description="Kiểm tra bản mới trên GitHub, cập nhật đồng loạt tất cả máy học sinh từ máy chủ hoặc đẩy tệp qua LAN."
                  colorClass="text-blue-700 dark:text-blue-400"
                  onClick={() => {
                    setSettingsTab("update");
                    setSettingsOpen(true);
                  }}
                />
                <RibbonBtn
                  icon={KeyRound}
                  label="Bản quyền"
                  description="Xem Mã máy, trạng thái dùng thử 7 ngày và nhập mã kích hoạt LHTKEY miễn phí từ tác giả."
                  colorClass="text-rose-600 dark:text-rose-400"
                  onClick={() => setLicenseOpen(true)}
                />
                <RibbonBtn
                  icon={CheckCircle2}
                  label="Kích hoạt máy HS"
                  description="Đồng bộ bản quyền đã kích hoạt của Máy Giáo Viên sang toàn bộ máy học sinh đang kết nối."
                  colorClass="text-emerald-700 dark:text-emerald-400"
                  onClick={handleSyncLicenseToStudents}
                />
              </div>
              <div className="text-[10px] font-bold text-center text-rose-600 dark:text-rose-400">
                Bản quyền & Cập nhật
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
            <span className="text-blue-100">GV:</span>
            <select
              value={labStore.activeTeacherId}
              onChange={(e) =>
                setLabStore((prev) => ({ ...prev, activeTeacherId: e.target.value }))
              }
              className="px-2 py-0.5 rounded bg-white text-slate-800 text-xs font-semibold outline-none max-w-[130px]"
              title="Giáo viên đang trực phòng máy"
            >
              {labStore.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-blue-100">Lớp:</span>
            <select
              value={labStore.activeClassId}
              onChange={(e) =>
                setLabStore((prev) => ({ ...prev, activeClassId: e.target.value }))
              }
              className="px-2 py-0.5 rounded bg-white text-slate-800 text-xs font-bold outline-none"
            >
              {labStore.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={activeShift}
              onChange={(e) =>
                setLabStore((prev) => ({ ...prev, activeShift: e.target.value }))
              }
              className="px-2 py-0.5 rounded bg-white text-slate-800 text-xs font-semibold outline-none"
              title="Chọn Ca / Nhóm thực hành"
            >
              {DEFAULT_SHIFTS.map((sh) => (
                <option key={sh} value={sh}>
                  {sh}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setAttendanceOpen(true)}
              className={`px-2.5 py-0.5 rounded text-xs font-bold flex items-center gap-1 transition-all ${
                checkinActive
                  ? "bg-emerald-400 text-slate-950 animate-pulse"
                  : "bg-white/20 hover:bg-white/30 text-white"
              }`}
              title="Điểm danh tự động theo LAN hoặc điểm danh trên máy học sinh"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />{" "}
              {checkinActive ? `Điểm danh (${liveCheckins.length})` : "Điểm danh"}
            </button>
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
                  onMessage={(st) => {
                    setMsgTargetStudent(st);
                    setMsgModalOpen(true);
                  }}
                  onInputLock={(st, locked) => void handleInputLock(locked, [st.id])}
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
        <RandomPickerModal
          students={enrichedStudents}
          onSyncStart={async (payload) => {
            await sendClassroomCommand(
              [],
              "picker_start",
              payload as unknown as Record<string, unknown>
            );
          }}
          onSyncStop={async () => {
            await sendClassroomCommand([], "picker_stop", {});
          }}
          onClose={() => setPickerOpen(false)}
        />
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

      {/* SEPARATE DEDICATED MODALS: Phòng máy | Sơ đồ phòng máy | Cập nhật & Tác giả */}
      {settingsOpen && (
        <div
          onClick={() => setSettingsOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${
              settingsTab === "seatmap" ? "max-w-4xl h-[84vh]" : "max-w-3xl max-h-[84vh]"
            } rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden`}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-cyan-600 text-white flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                {settingsTab === "lab" && (
                  <>
                    <ShieldCheck className="w-5 h-5" /> Cài đặt Phòng máy &amp; Mật khẩu
                  </>
                )}
                {settingsTab === "seatmap" && (
                  <>
                    <LayoutGrid className="w-5 h-5" /> Sơ đồ Phòng máy
                  </>
                )}
                {settingsTab === "update" && (
                  <>
                    <CloudDownload className="w-5 h-5" /> Cập nhật Phần mềm &amp; Thông tin Tác giả
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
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
                      <div className="relative">
                        <input
                          type={showPassphrase ? "text" : "password"}
                          value={passphrase}
                          onChange={(e) => setPassphrase(e.target.value)}
                          className="w-full pl-3.5 pr-10 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassphrase((v) => !v)}
                          title={showPassphrase ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showPassphrase ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        Mật khẩu chuyển đổi (Học sinh → Giáo viên)
                      </label>
                      <div className="relative">
                        <input
                          type={showAdminPassword ? "text" : "password"}
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          className="w-full pl-3.5 pr-10 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminPassword((v) => !v)}
                          title={showAdminPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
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

              {settingsTab === "seatmap" && (() => {
                const renderSeatSlot = (index: number, labelPrefix = "Vị trí") => {
                  const s = enrichedStudents[index];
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
                • Tự động lưu về máy giáo viên:{" "}
                <strong>
                  Desktop\Bài tập HS làm\{activeClassFolderLabel}\&lt;Tên máy&gt;
                </strong>{" "}
                (tự tạo theo lớp/ca đang dạy)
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
                  onClick={() => setProcessStudent(zoomStudent)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5"
                  title="Xem và tắt từ xa các ứng dụng đang chạy trên máy này"
                >
                  <AppWindow className="w-3.5 h-3.5" /> Ứng dụng đang chạy
                </button>
                <button
                  type="button"
                  onClick={() => void handleTakeSnapshot(zoomStudent, zoomHdFrame)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                  title="Chụp ảnh màn hình học sinh lưu vào Desktop\\MinhChung_LopHocTin"
                >
                  <Camera className="w-3.5 h-3.5" /> Chụp minh chứng
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleShowcase(zoomStudent)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                    showcaseStudentId === zoomStudent.id
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white"
                  }`}
                >
                  <Cast className="w-3.5 h-3.5" />
                  {showcaseStudentId === zoomStudent.id ? "Dừng chiếu cả lớp" : "Chiếu lên cả lớp"}
                </button>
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
          onClick={() => {
            setMsgModalOpen(false);
            setMsgTargetStudent(null);
          }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800"
          >
            <h3 className="font-bold text-sm">
              {msgTargetStudent
                ? `Gửi tin nhắn riêng tới ${msgTargetStudent.machine_name}${
                    msgTargetStudent.student_name ? ` (${msgTargetStudent.student_name})` : ""
                  }`
                : `Gửi tin nhắn tới ${targetIds.length} máy`}
            </h3>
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

      {/* Open URL/App Quick Launch Modal */}
      <QuickLaunchModal
        open={urlModalOpen}
        targetCount={targetIds.length}
        onClose={() => setUrlModalOpen(false)}
        onLaunch={async (target, label) => {
          if (targetIds.length === 0) {
            showToast("Chưa có máy học sinh trực tuyến nào!");
            return;
          }
          await sendClassroomCommand(targetIds, "open", { target });
          showToast(`Đã gửi lệnh mở "${label || target}" trên ${targetIds.length} máy`);
          setUrlModalOpen(false);
        }}
      />

      {/* Remote Student Running Apps & Process Manager Modal */}
      <StudentProcessModal
        student={processStudent}
        onClose={() => setProcessStudent(null)}
        onNotify={(msg) => showToast(msg)}
      />

      {/* Gradebook & Process Evaluation Modal */}
      <GradebookModal
        open={gradebookOpen}
        store={labStore}
        onChangeStore={(next) => setLabStore(next)}
        onClose={() => setGradebookOpen(false)}
        onNotify={(msg) => showToast(msg)}
      />

      {/* Lab Hardware Maintenance Tracker Modal */}
      <MaintenanceModal
        open={maintenanceOpen}
        store={labStore}
        onChangeStore={(next) => setLabStore(next)}
        onClose={() => setMaintenanceOpen(false)}
        onNotify={(msg) => showToast(msg)}
      />

      {/* Dedicated Attendance Modal (Auto LAN + Student PC Check-in + Lab Usage Log) */}
      <AttendanceModal
        open={attendanceOpen}
        store={labStore}
        connectedStudents={enrichedStudents}
        liveCheckins={liveCheckins}
        checkinActive={checkinActive}
        onStartStudentCheckin={async (payload) => {
          if (targetIds.length === 0) {
            showToast("Chưa có máy học sinh trực tuyến nào để gửi phiếu điểm danh!");
            return;
          }
          await sendClassroomCommand(targetIds, "checkin_start", payload);
          setCheckinActive(true);
          showToast(`Đã gửi phiếu điểm danh lên màn hình ${targetIds.length} máy học sinh!`);
        }}
        onStopStudentCheckin={async () => {
          await sendClassroomCommand([], "checkin_stop", {});
          setCheckinActive(false);
          showToast("Đã đóng phiếu điểm danh trên tất cả máy học sinh.");
        }}
        onClearCheckins={() => setLiveCheckins([])}
        onChangeStore={(next) => setLabStore(next)}
        onClose={() => setAttendanceOpen(false)}
        onNotify={(msg) => showToast(msg)}
      />

      {/* Class Manager, Shifts, Multi-Teacher & Lab Usage Log Modal */}
      <ClassManagerModal
        open={classManagerOpen}
        initialTab={classManagerTab}
        store={labStore}
        connectedStudents={students}
        onChangeStore={(next) => {
          setLabStore(next);
          const gv = next.teachers.find((t) => t.id === next.activeTeacherId);
          if (gv && gv.name && gv.name !== teacherName) {
            setTeacherName(gv.name);
          }
        }}
        onClose={() => setClassManagerOpen(false)}
        onNotify={(msg) => showToast(msg)}
      />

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

      {/* Practice Timer & Pinned Links Modal */}
      {timerModalOpen && (
        <div
          onClick={() => setTimerModalOpen(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" /> Đồng hồ thực hành &amp; Ghim liên kết học tập
              </h3>
              <button type="button" onClick={() => setTimerModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Timer section */}
            <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-2.5">
              <div className="text-xs font-bold text-blue-800 dark:text-blue-300">
                1. Đồng hồ đếm ngược trên màn hình máy học sinh
              </div>
              <input
                value={timerTaskTitle}
                onChange={(e) => setTimerTaskTitle(e.target.value)}
                placeholder="Tên bài thực hành..."
                className="w-full px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {[5, 10, 15, 20, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTimerMinutes(m)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      timerMinutes === m
                        ? "bg-blue-600 text-white"
                        : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {m} phút
                  </button>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    if (targetIds.length === 0) {
                      showToast("Chưa có máy học sinh trực tuyến!");
                      return;
                    }
                    await sendClassroomCommand(targetIds, "practice_timer", {
                      seconds: timerMinutes * 60,
                      title: timerTaskTitle.trim() || "Thực hành Tin học",
                    });
                    showToast(`Đã bật đồng hồ ${timerMinutes} phút trên ${targetIds.length} máy học sinh`);
                  }}
                  className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  Bắt đầu đếm ngược ({targetIds.length} máy)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await sendClassroomCommand(targetIds, "practice_timer", { seconds: 0 });
                    showToast("Đã tắt đồng hồ đếm ngược trên máy học sinh");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
                >
                  Tắt đồng hồ
                </button>
              </div>
            </div>

            {/* Pinned links section */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 space-y-2.5">
              <div className="text-xs font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5" /> 2. Ghim liên kết học tập lên Bàn học số của HS
              </div>
              <div className="flex gap-1.5">
                <input
                  value={pinLinkTitle}
                  onChange={(e) => setPinLinkTitle(e.target.value)}
                  placeholder="Tên nút (VD: Azota)"
                  className="w-32 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
                <input
                  value={pinLinkUrl}
                  onChange={(e) => setPinLinkUrl(e.target.value)}
                  placeholder="https://azota.vn"
                  className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!pinLinkUrl.trim()) return;
                    const url = pinLinkUrl.trim().startsWith("http")
                      ? pinLinkUrl.trim()
                      : `https://${pinLinkUrl.trim()}`;
                    setPinnedLinksList((prev) => [
                      ...prev,
                      { title: pinLinkTitle.trim() || url, url },
                    ]);
                    setPinLinkTitle("");
                    setPinLinkUrl("");
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1 max-h-28 overflow-y-auto">
                {pinnedLinksList.map((lnk, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200/70 dark:border-slate-800"
                  >
                    <span className="truncate">
                      <strong>{lnk.title}</strong> — <span className="text-slate-400">{lnk.url}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPinnedLinksList((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-slate-400 hover:text-rose-600 ml-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (targetIds.length === 0) {
                    showToast("Chưa có máy học sinh trực tuyến!");
                    return;
                  }
                  await sendClassroomCommand(targetIds, "pinned_links", { links: pinnedLinksList });
                  showToast(`Đã ghim ${pinnedLinksList.length} liên kết lên ${targetIds.length} máy học sinh`);
                }}
                className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Gửi danh sách liên kết tới {targetIds.length} máy học sinh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Award Star Modal */}
      {starModalOpen && (
        <div
          onClick={() => setStarModalOpen(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2 text-amber-600">
                <Star className="w-4 h-4 fill-amber-400" /> Tặng Sao khen thưởng ({targetIds.length} máy)
              </h3>
              <button type="button" onClick={() => setStarModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={starReason}
              onChange={(e) => setStarReason(e.target.value)}
              placeholder="Lời khen thưởng..."
              className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStarModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (targetIds.length === 0) {
                    showToast("Hãy chọn máy học sinh để tặng sao!");
                    return;
                  }
                  await sendClassroomCommand(targetIds, "award_star", {
                    stars: 1,
                    reason: starReason.trim() || "Làm bài rất tốt!",
                  });
                  const targeted = enrichedStudents.filter((s) => targetIds.includes(s.id));
                  if (targeted.length > 0) {
                    setLabStore((prev) => ({
                      ...prev,
                      gradeEntries: [
                        ...targeted.map((st) => ({
                          id: `st_${Date.now()}_${st.id}`,
                          date: new Date().toISOString().slice(0, 10),
                          className: activeClass,
                          machineName: st.machine_name,
                          studentName: st.student_name || st.machine_name,
                          kind: "star" as const,
                          value: 1,
                          label: starReason.trim() || "Khen thưởng",
                        })),
                        ...(prev.gradeEntries || []),
                      ],
                    }));
                  }
                  showToast(`⭐ Đã tặng sao khen thưởng cho ${targetIds.length} máy học sinh!`);
                  setStarModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white"
              >
                ⭐ Tặng +1 Sao ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Inbox (Chat & Hardware Issues) Modal */}
      {inboxOpen && (
        <div
          onClick={() => setInboxOpen(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Inbox className="w-4 h-4 text-indigo-600" /> Hộp thư Hỏi đáp &amp; Báo lỗi máy từ Học sinh (
                {studentInbox.length})
              </h3>
              <div className="flex items-center gap-2">
                {studentInbox.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStudentInbox([])}
                    className="text-xs text-slate-400 hover:text-rose-600 font-semibold"
                  >
                    Xóa tất cả
                  </button>
                )}
                <button type="button" onClick={() => setInboxOpen(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {studentInbox.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400">
                  Chưa có tin nhắn hỏi bài hay báo lỗi máy tính nào từ học sinh.
                </p>
              ) : (
                studentInbox.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border space-y-2 ${
                      item.kind === "issue"
                        ? "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900"
                        : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold flex items-center gap-1.5">
                        {item.kind === "issue" ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                        )}
                        {item.machine_name}
                        {item.student_name ? ` (${item.student_name})` : ""}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">{item.time}</span>
                    </div>
                    <div className="text-xs text-slate-800 dark:text-slate-100">{item.text}</div>
                    <div className="flex gap-1.5">
                      <input
                        value={replyTextMap[item.id] || ""}
                        onChange={(e) =>
                          setReplyTextMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        onKeyDown={async (e) => {
                          if (e.key === "Enter" && (replyTextMap[item.id] || "").trim()) {
                            await sendClassroomCommand([item.client_id], "message", {
                              text: (replyTextMap[item.id] || "").trim(),
                            });
                            setReplyTextMap((prev) => ({ ...prev, [item.id]: "" }));
                            showToast(`Đã trả lời riêng tới ${item.machine_name}`);
                          }
                        }}
                        placeholder={`Trả lời riêng cho ${item.machine_name}...`}
                        className="flex-1 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const txt = (replyTextMap[item.id] || "").trim();
                          if (!txt) return;
                          await sendClassroomCommand([item.client_id], "message", { text: txt });
                          setReplyTextMap((prev) => ({ ...prev, [item.id]: "" }));
                          showToast(`Đã trả lời riêng tới ${item.machine_name}`);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" /> Trả lời
                      </button>
                    </div>
                  </div>
                ))
              )}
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
