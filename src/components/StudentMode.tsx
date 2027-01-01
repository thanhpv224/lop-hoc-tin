// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Modern Student Dashboard (Bàn học số, Nộp bài 1 chạm, Hỏi đáp 2 chiều, Timer, Sao & Báo lỗi)

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderOpen,
  Hand,
  KeyRound,
  Link2,
  Lock,
  MessageSquare,
  Minimize2,
  Monitor,
  Moon,
  Plug,
  PlugZap,
  Send,
  Settings,
  ShieldAlert,
  Star,
  Sun,
  Upload,
  Wrench,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { PickerStage, type PickerPayload } from "./PickerStage";
import {
  StudentActivityOverlay,
  type ExamPayload,
  type GamePayload,
} from "./StudentActivityOverlay";
import {
  checkAndInstallOnlineUpdate,
  getLicenseStatus,
  hideToTray,
  listenEvent,
  openExternalUrl,
  openStudentFolder,
  startStudentAgent,
  stopStudentAgent,
  studentRaiseHand,
  studentSendEvent,
  studentSubmitWork,
  type LicenseStatus,
} from "../lib/tauri";

interface ChatItem {
  id: string;
  from: "teacher" | "student" | "system";
  text: string;
  time: string;
}

interface PinnedLink {
  title: string;
  url: string;
}

interface StudentModeProps {
  defaultPassphrase: string;
  adminPassword: string;
  defaultPort: number;
  initialMachineName: string;
  initialStudentName: string;
  initialTeacherIp: string;
  autoConnect?: boolean;
  onSaveStudentPrefs: (prefs: {
    machine_name: string;
    student_name: string;
    teacher_ip: string;
  }) => void;
  onBackToTeacher: () => void;
}

const DEFAULT_STUDY_LINKS: PinnedLink[] = [
  { title: "Scratch Online", url: "https://scratch.mit.edu" },
  { title: "OLM.vn (Học trực tuyến)", url: "https://olm.vn" },
  { title: "Luyện gõ 10 ngón", url: "https://www.typingclub.com" },
];

const ISSUE_CATEGORIES = [
  "Chuột bị liệt / khó bấm",
  "Bàn phím bị kẹt / hỏng phím",
  "Mất kết nối Internet",
  "Màn hình mờ / nhấp nháy",
  "Thiếu phần mềm thực hành",
  "Loa / Tai nghe không có tiếng",
];

function playSoftChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore audio failure
  }
}

export const StudentMode: React.FC<StudentModeProps> = ({
  defaultPassphrase,
  adminPassword,
  defaultPort,
  initialMachineName,
  initialStudentName,
  initialTeacherIp,
  autoConnect = true,
  onSaveStudentPrefs,
  onBackToTeacher,
}) => {
  const [dark, setDark] = useState(false);
  const [teacherIp, setTeacherIp] = useState(initialTeacherIp);
  const [machineName, setMachineName] = useState(initialMachineName || "MAY-01");
  const [studentName, setStudentName] = useState(initialStudentName || "");
  const [passphrase, setPassphrase] = useState(defaultPassphrase);
  const [running, setRunning] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connectedTarget, setConnectedTarget] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [inputLocked, setInputLocked] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [handReason, setHandReason] = useState<string>("");
  const [broadcastImg, setBroadcastImg] = useState<string | null>(null);
  const [activeExam, setActiveExam] = useState<ExamPayload | null>(null);
  const [activeGame, setActiveGame] = useState<GamePayload | null>(null);
  const [activePicker, setActivePicker] = useState<PickerPayload | null>(null);
  const [activeCheckin, setActiveCheckin] = useState<{
    className: string;
    shift: string;
    teacherName: string;
    lessonTitle: string;
  } | null>(null);
  const [checkinNameInput, setCheckinNameInput] = useState(initialStudentName || "");
  const [checkinNoteInput, setCheckinNoteInput] = useState("");
  const [checkinDone, setCheckinDone] = useState(false);
  const [studentLicense, setStudentLicense] = useState<LicenseStatus | null>(null);

  // Modern Student Dashboard states
  const [chatHistory, setChatHistory] = useState<ChatItem[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [pinnedLinks, setPinnedLinks] = useState<PinnedLink[]>(DEFAULT_STUDY_LINKS);
  const [stars, setStars] = useState<number>(0);
  const [starBanner, setStarBanner] = useState<string | null>(null);
  const [timerTotal, setTimerTotal] = useState<number>(0);
  const [timerLeft, setTimerLeft] = useState<number>(0);
  const [timerTitle, setTimerTitle] = useState<string>("Thực hành Tin học");
  const [submitInfo, setSubmitInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Modals
  const [showConnConfig, setShowConnConfig] = useState(false);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueCategory, setIssueCategory] = useState(ISSUE_CATEGORIES[0]);
  const [issueDetail, setIssueDetail] = useState("");
  const [authModal, setAuthModal] = useState<null | "teacher" | "disconnect" | "config">(null);
  const [pwdInput, setPwdInput] = useState("");
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Live clock for Lock Screen
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  );

  const broadcastWatchdogRef = useRef<number | null>(null);
  const autoStartedRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => setStatusToast((cur) => (cur === msg ? null : cur)), 4000);
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  // Live clock tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Practice countdown timer tick
  useEffect(() => {
    if (timerLeft <= 0) return;
    const id = window.setInterval(() => {
      setTimerLeft((prev) => {
        const next = prev - 1;
        if (next === 180) {
          playSoftChime();
          showToast("⏰ Còn 3 phút nữa hết giờ thực hành! Các em nhớ lưu bài.");
        } else if (next === 0) {
          playSoftChime();
          showToast("⏰ Đã hết giờ thực hành! Hãy bấm 'Nộp bài ngay' để gửi bài cho giáo viên.");
        }
        return Math.max(0, next);
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerLeft > 0]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const clearWatchdog = () => {
      if (broadcastWatchdogRef.current !== null) {
        window.clearTimeout(broadcastWatchdogRef.current);
        broadcastWatchdogRef.current = null;
      }
    };
    const pushMsg = (from: ChatItem["from"], text: string) => {
      const time = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      setChatHistory((prev) => [
        ...prev,
        { id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, from, text, time },
      ]);
    };

    (async () => {
      try {
        setStudentLicense(await getLicenseStatus());
      } catch {
        // ignore
      }
      cleanups.push(
        await listenEvent<LicenseStatus>("student-license-updated", (st) => {
          setStudentLicense(st);
          pushMsg("system", "✓ Phần mềm đã được kích hoạt bản quyền theo Máy Giáo Viên.");
        })
      );
      cleanups.push(
        await listenEvent<{ connected: boolean; target?: string }>("student-status", (s) => {
          setConnected(s.connected);
          if (s.connected && s.target) {
            setConnectedTarget(s.target);
          } else if (!s.connected) {
            setConnectedTarget(null);
            clearWatchdog();
            setBroadcastImg(null);
          }
        })
      );
      cleanups.push(
        await listenEvent<{ ok: boolean; action: string }>("student-admin-verify", async (res) => {
          setVerifying(false);
          if (!res.ok) {
            setPwdError("Sai mật khẩu xác nhận từ Máy Giáo Viên! Không thể thực hiện.");
            return;
          }
          setAuthModal(null);
          setPwdInput("");
          setPwdError(null);
          if (res.action === "disconnect") {
            await stopStudentAgent();
            setRunning(false);
            setConnected(false);
            setConnectedTarget(null);
            setBroadcastImg(null);
          } else if (res.action === "teacher") {
            await stopStudentAgent();
            setRunning(false);
            onBackToTeacher();
          } else if (res.action === "config") {
            setShowConnConfig(true);
          }
        })
      );
      cleanups.push(
        await listenEvent<string>("broadcast-frame", (b64) => {
          setBroadcastImg(b64);
          clearWatchdog();
          broadcastWatchdogRef.current = window.setTimeout(() => {
            setBroadcastImg(null);
          }, 4000);
        })
      );
      cleanups.push(
        await listenEvent("broadcast-stop", () => {
          clearWatchdog();
          setBroadcastImg(null);
        })
      );
      cleanups.push(
        await listenEvent<boolean>("student-lock", (on) => {
          setLocked(on);
        })
      );
      cleanups.push(
        await listenEvent<boolean>("student-input-lock", (on) => {
          setInputLocked(on);
        })
      );
      cleanups.push(
        await listenEvent<string>("teacher-message", (msg) => {
          playSoftChime();
          pushMsg("teacher", msg);
          showToast(`💬 Giáo viên: ${msg}`);
        })
      );
      cleanups.push(
        await listenEvent<{ seconds: number; title?: string }>("student-timer", (ev) => {
          const secs = Number(ev.seconds) || 0;
          setTimerTotal(secs);
          setTimerLeft(secs);
          if (ev.title) setTimerTitle(ev.title);
          if (secs > 0) {
            playSoftChime();
            const mins = Math.round(secs / 60);
            pushMsg("system", `⏱ Giáo viên bắt đầu đếm giờ: ${ev.title || "Thực hành"} (${mins} phút)`);
          } else {
            pushMsg("system", "⏱ Giáo viên đã tắt đồng hồ đếm giờ.");
          }
        })
      );
      cleanups.push(
        await listenEvent<{ links: PinnedLink[] }>("student-pinned-links", (ev) => {
          if (Array.isArray(ev.links) && ev.links.length > 0) {
            setPinnedLinks(ev.links);
            pushMsg("system", `📌 Giáo viên vừa ghim ${ev.links.length} liên kết học tập mới.`);
          }
        })
      );
      cleanups.push(
        await listenEvent<{ stars?: number; reason?: string }>("student-award-star", (ev) => {
          const add = Number(ev.stars) || 1;
          const reason = ev.reason || "Làm bài rất tốt!";
          setStars((prev) => prev + add);
          playSoftChime();
          const msg = `⭐ Chúc mừng! Em được Giáo viên tặng +${add} sao: "${reason}"`;
          setStarBanner(msg);
          pushMsg("system", msg);
          window.setTimeout(() => setStarBanner(null), 8000);
        })
      );
      cleanups.push(
        await listenEvent<ExamPayload>("student-exam-start", (payload) => {
          setActiveGame(null);
          setActiveExam(payload);
        })
      );
      cleanups.push(
        await listenEvent("student-exam-stop", () => {
          setActiveExam(null);
        })
      );
      cleanups.push(
        await listenEvent<GamePayload>("student-game-start", (payload) => {
          setActiveExam(null);
          setActiveGame(payload);
        })
      );
      cleanups.push(
        await listenEvent("student-game-stop", () => {
          setActiveGame(null);
        })
      );
      cleanups.push(
        await listenEvent<PickerPayload>("student-picker-start", (payload) => {
          setActivePicker(payload);
        })
      );
      cleanups.push(
        await listenEvent("student-picker-stop", () => {
          setActivePicker(null);
        })
      );
      cleanups.push(
        await listenEvent<{
          className?: string;
          shift?: string;
          teacherName?: string;
          lessonTitle?: string;
        }>("student-checkin-start", (ev) => {
          playSoftChime();
          setCheckinDone(false);
          setCheckinNoteInput("");
          setActiveCheckin({
            className: ev.className || "",
            shift: ev.shift || "Cả lớp",
            teacherName: ev.teacherName || "Giáo viên",
            lessonTitle: ev.lessonTitle || "Thực hành Tin học",
          });
        })
      );
      cleanups.push(
        await listenEvent("student-checkin-stop", () => {
          setActiveCheckin(null);
        })
      );
      cleanups.push(
        await listenEvent("student-online-update", async () => {
          try {
            await studentSendEvent("update_status", {
              message: "Đang kiểm tra bản mới trên GitHub...",
            });
            const res = await checkAndInstallOnlineUpdate((msg) => {
              void studentSendEvent("update_status", { message: msg });
            });
            await studentSendEvent("update_status", { message: res.message });
          } catch (err) {
            await studentSendEvent("update_status", {
              message: `Lỗi cập nhật: ${String(err)}`,
            });
          }
        })
      );
    })();
    return () => {
      clearWatchdog();
      cleanups.forEach((fn) => fn());
    };
  }, [onBackToTeacher]);

  // Auto-connect on startup when Student mode is active
  useEffect(() => {
    if (autoConnect && !autoStartedRef.current) {
      autoStartedRef.current = true;
      void (async () => {
        await startStudentAgent({
          teacherIp: teacherIp.trim(),
          port: defaultPort,
          passphrase,
          machineName: machineName.trim() || "MAY-01",
          studentName: studentName.trim(),
        });
        setRunning(true);
      })();
    }
  }, [autoConnect, defaultPort, machineName, passphrase, studentName, teacherIp]);

  const handleConnect = async () => {
    if (running) {
      setAuthModal("disconnect");
      setPwdInput("");
      setPwdError(null);
      return;
    }
    onSaveStudentPrefs({
      machine_name: machineName.trim() || "MAY-01",
      student_name: studentName.trim(),
      teacher_ip: teacherIp.trim(),
    });
    await startStudentAgent({
      teacherIp: teacherIp.trim(),
      port: defaultPort,
      passphrase,
      machineName: machineName.trim() || "MAY-01",
      studentName: studentName.trim(),
    });
    setRunning(true);
    setShowConnConfig(false);
  };

  const verifyAdminAction = async () => {
    if (!pwdInput.trim()) {
      setPwdError("Vui lòng nhập mật khẩu giáo viên!");
      return;
    }
    const action = authModal || "teacher";

    if (connected) {
      setVerifying(true);
      setPwdError(null);
      await studentSendEvent("verify_admin_pwd", {
        password: pwdInput,
        action,
      });
      return;
    }

    const expected = adminPassword || defaultPassphrase;
    if (pwdInput !== expected) {
      setPwdError("Sai mật khẩu giáo viên! Vui lòng thử lại.");
      return;
    }
    setAuthModal(null);
    setPwdInput("");
    setPwdError(null);
    if (action === "disconnect") {
      await stopStudentAgent();
      setRunning(false);
      setConnected(false);
      setConnectedTarget(null);
      setBroadcastImg(null);
    } else if (action === "teacher") {
      await stopStudentAgent();
      setRunning(false);
      onBackToTeacher();
    } else if (action === "config") {
      setShowConnConfig(true);
    }
  };

  const handleSmartHand = async (reason: string) => {
    const isSame = handRaised && handReason === reason;
    const next = !isSame;
    setHandRaised(next);
    setHandReason(next ? reason : "");
    await studentRaiseHand(next);
    if (next) {
      await studentSendEvent("student_chat", { text: `[${reason}]` });
      showToast(`Đã báo giáo viên: ${reason}`);
    } else {
      showToast("Đã hạ tay.");
    }
  };

  const handleSendChat = async () => {
    const text = chatInput.trim();
    if (!text) return;
    if (!connected) {
      showToast("Máy chưa kết nối tới Giáo viên!");
      return;
    }
    await studentSendEvent("student_chat", { text });
    const time = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    setChatHistory((prev) => [
      ...prev,
      { id: `${Date.now()}`, from: "student", text, time },
    ]);
    setChatInput("");
  };

  const handleOpenFolder = async (folder: string) => {
    try {
      await openStudentFolder(folder);
      showToast(`Đã mở thư mục Desktop\\${folder}`);
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleSubmitWork = async () => {
    if (!connected) {
      showToast("Chưa kết nối tới Máy Giáo Viên để nộp bài!");
      return;
    }
    setSubmitting(true);
    try {
      const count = await studentSubmitWork("Bài tập HS làm");
      const time = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      const msg =
        count > 0
          ? `Đã nộp lúc ${time} (${count} tệp)`
          : `Thư mục "Bài tập HS làm" hiện đang trống (0 tệp)`;
      setSubmitInfo(msg);
      showToast(count > 0 ? `✓ Nộp bài thành công: ${count} tệp!` : msg);
    } catch (err) {
      showToast(String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendIssue = async () => {
    if (!connected) {
      showToast("Chưa kết nối tới Máy Giáo Viên!");
      return;
    }
    await studentSendEvent("student_issue", {
      category: issueCategory,
      detail: issueDetail.trim(),
    });
    const time = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    setChatHistory((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        from: "system",
        text: `⚠️ Đã báo sự cố tới Giáo viên: ${issueCategory}${issueDetail.trim() ? ` — ${issueDetail.trim()}` : ""}`,
        time,
      },
    ]);
    setIssueDetail("");
    setIssueModalOpen(false);
    showToast("Đã gửi báo cáo sự cố máy tới Giáo viên!");
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  };

  // Fullscreen Student Check-in Overlay (Điểm danh trên máy học sinh)
  if (activeCheckin) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-950 text-white flex items-center justify-center p-6 z-50">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-extrabold">Phiếu Điểm Danh Đầu Giờ</h2>
            <p className="text-xs text-slate-500">
              Lớp <strong>{activeCheckin.className}</strong> ({activeCheckin.shift}) • GV:{" "}
              <strong>{activeCheckin.teacherName}</strong>
            </p>
            <div className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
              {activeCheckin.lessonTitle}
            </div>
          </div>

          {checkinDone ? (
            <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
              <div className="text-emerald-700 dark:text-emerald-300 font-extrabold text-sm">
                ✓ Em đã điểm danh thành công!
              </div>
              <p className="text-xs text-slate-500">
                Thông tin có mặt đã được gửi về Máy Giáo Viên.
              </p>
              <button
                type="button"
                onClick={() => setActiveCheckin(null)}
                className="mt-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Quay về màn hình thực hành
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Họ và tên của em (Máy {machineName})
                </label>
                <input
                  autoFocus
                  value={checkinNameInput}
                  onChange={(e) => setCheckinNameInput(e.target.value)}
                  placeholder="Nhập họ tên của em..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Ghi chú thêm (nếu ngồi chung máy hoặc cần báo GV)
                </label>
                <input
                  value={checkinNoteInput}
                  onChange={(e) => setCheckinNoteInput(e.target.value)}
                  placeholder="VD: Ngồi chung máy với bạn Bình (không bắt buộc)"
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  const finalName = checkinNameInput.trim() || studentName || machineName;
                  if (checkinNameInput.trim()) {
                    setStudentName(checkinNameInput.trim());
                  }
                  await studentSendEvent("student_checkin", {
                    student_name: finalName,
                    note: checkinNoteInput.trim(),
                  });
                  setCheckinDone(true);
                  const time = new Date().toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  setChatHistory((prev) => [
                    ...prev,
                    {
                      id: `ck_${Date.now()}`,
                      from: "system",
                      text: `✓ Em (${finalName}) đã điểm danh có mặt lúc ${time}.`,
                      time,
                    },
                  ]);
                }}
                className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" /> XÁC NHẬN CÓ MẶT (ĐIỂM DANH)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Fullscreen Synchronized Random Picker Overlay
  if (activePicker) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 text-white flex flex-col items-center justify-center p-6 z-50">
        <div className="w-full max-w-3xl flex flex-col items-center gap-5">
          <div className="px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold tracking-wide text-cyan-200">
            🎲 LỚP HỌC TIN • GỌI NGẪU NHIÊN TRỰC TIẾP TỪ GIÁO VIÊN
          </div>
          <PickerStage payload={activePicker} localMachineName={machineName} />
        </div>
      </div>
    );
  }

  // Fullscreen Exam or Game Activity
  if (activeExam || activeGame) {
    return (
      <StudentActivityOverlay
        exam={activeExam}
        game={activeGame}
        studentName={studentName || machineName}
        onFinishExam={() => setActiveExam(null)}
        onFinishGame={() => setActiveGame(null)}
      />
    );
  }

  // Fullscreen Broadcast Viewer
  if (broadcastImg) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
        <img
          src={`data:image/jpeg;base64,${broadcastImg}`}
          alt="Màn hình giáo viên"
          className="max-w-full max-h-full object-contain"
        />
        <div className="fixed top-3 left-3 px-3.5 py-1.5 rounded-full bg-slate-900/85 text-white text-xs font-semibold backdrop-blur border border-white/15 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          Lớp Học Tin • Đang xem trình chiếu màn hình Giáo viên
        </div>
      </div>
    );
  }

  // Upgraded Modern Fullscreen Lock Overlay
  if (locked) {
    const todayStr = new Date().toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 text-white flex flex-col items-center justify-center gap-5 z-50 p-6">
        <div className="text-6xl font-black tracking-wider font-mono text-cyan-300 drop-shadow">
          {clockText}
        </div>
        <div className="text-sm text-blue-200/80 capitalize">{todayStr}</div>

        <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mt-2">
          <Lock className="w-8 h-8 text-amber-400" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-center">
          Màn hình đang tạm khóa — Chú ý nghe giảng
        </h1>
        <p className="text-slate-300 text-sm text-center max-w-md">
          Vui lòng nhìn lên bảng và lắng nghe hướng dẫn của giáo viên. Màn hình sẽ tự mở khi giáo viên cho phép.
        </p>
        <div className="mt-6 px-4 py-1.5 rounded-full bg-white/10 text-xs text-blue-100 font-semibold">
          {machineName} {studentName ? `• ${studentName}` : ""} • Lớp Học Tin (Phạm Văn Thành)
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Input Lock Top Ribbon */}
      {inputLocked && (
        <div className="flex-shrink-0 bg-amber-500 text-slate-950 px-4 py-1.5 text-xs font-extrabold text-center shadow">
          🔒 Giáo viên đang tạm khóa chuột &amp; bàn phím — Các em hãy tập trung nghe giảng!
        </div>
      )}

      {/* Star Celebration Banner */}
      {starBanner && (
        <div className="flex-shrink-0 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 px-4 py-2 text-sm font-extrabold text-center shadow-md animate-pulse">
          {starBanner}
        </div>
      )}

      {/* TOP BAR */}
      <header className="flex-shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Logo size={34} subtitle={`Bàn học số • ${machineName}`} />
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 ${
                connected
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  connected ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
                }`}
              />
              {connected ? `Đã kết nối (${connectedTarget ?? "LAN"})` : "Đang tìm Máy Giáo Viên..."}
            </span>

            {stars > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-extrabold flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> {stars} sao
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            title="Đổi giao diện Sáng / Tối"
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!connected) {
                setShowConnConfig(true);
              } else {
                setAuthModal("config");
                setPwdInput("");
                setPwdError(null);
              }
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
            title="Cấu hình kết nối LAN (dành cho Giáo viên)"
          >
            <Settings className="w-3.5 h-3.5" /> Cài đặt
          </button>

          <button
            type="button"
            onClick={() => void hideToTray()}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
            title="Thu gọn vào khay hệ thống (System Tray)"
          >
            <Minimize2 className="w-3.5 h-3.5" /> Ẩn khay
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthModal("teacher");
              setPwdInput("");
              setPwdError(null);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
            title="Chuyển về giao diện Giáo viên (cần mật khẩu)"
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-500" /> Về GV
          </button>
        </div>
      </header>

      {/* PRACTICE TIMER BAR (when active) */}
      {timerLeft > 0 && (
        <div className="flex-shrink-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 flex items-center justify-between gap-4 shadow">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-cyan-200 animate-pulse" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-blue-100">
                Đồng hồ giờ thực hành
              </div>
              <div className="text-sm font-extrabold">{timerTitle}</div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block w-44 h-2 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-cyan-300 transition-all duration-1000"
                style={{ width: `${timerTotal > 0 ? Math.round((timerLeft / timerTotal) * 100) : 0}%` }}
              />
            </div>
            <div className="text-2xl font-black font-mono tracking-wider">
              {formatTimer(timerLeft)}
            </div>
          </div>
        </div>
      )}

      {/* MAIN STUDENT DASHBOARD */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT 7 COLUMNS: Study Tools, Folders, Submit, Links & Smart Actions */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Tài liệu & Nộp bài 1 chạm */}
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-sm flex items-center gap-2 text-slate-800 dark:text-white">
                  <BookOpen className="w-4 h-4 text-blue-600" /> Tài liệu &amp; Nộp bài thực hành
                </h2>
                {submitInfo && (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {submitInfo}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => void handleOpenFolder("Tài liệu học")}
                  className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 hover:bg-blue-100/80 dark:hover:bg-blue-950/50 border border-blue-200/80 dark:border-blue-900/60 text-left transition-all group"
                >
                  <FolderOpen className="w-6 h-6 text-blue-600 mb-2 group-hover:scale-105 transition-transform" />
                  <div className="font-bold text-xs text-slate-900 dark:text-white">
                    Mở Tài liệu học
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Xem bài giảng &amp; tệp mẫu GV gửi
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void handleOpenFolder("Bài tập HS làm")}
                  className="p-4 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 hover:bg-purple-100/80 dark:hover:bg-purple-950/50 border border-purple-200/80 dark:border-purple-900/60 text-left transition-all group"
                >
                  <FolderOpen className="w-6 h-6 text-purple-600 mb-2 group-hover:scale-105 transition-transform" />
                  <div className="font-bold text-xs text-slate-900 dark:text-white">
                    Mở Bài tập HS làm
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Nơi em lưu bài làm trên Desktop
                  </div>
                </button>

                <button
                  type="button"
                  disabled={submitting || !connected}
                  onClick={() => void handleSubmitWork()}
                  className="p-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-left transition-all shadow-md shadow-emerald-600/20 group"
                >
                  <Upload className="w-6 h-6 mb-2 group-hover:-translate-y-0.5 transition-transform" />
                  <div className="font-extrabold text-xs">
                    {submitting ? "Đang gửi bài..." : "Nộp bài ngay cho GV"}
                  </div>
                  <div className="text-[11px] text-emerald-100 mt-0.5">
                    Gửi bài trong Desktop\Bài tập HS làm
                  </div>
                </button>
              </div>
            </section>

            {/* 2. Đường link & Nhiệm vụ học tập GV ghim */}
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
              <h2 className="font-extrabold text-sm flex items-center gap-2 text-slate-800 dark:text-white">
                <Link2 className="w-4 h-4 text-indigo-600" /> Liên kết học tập nhanh
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {pinnedLinks.map((lnk, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void openExternalUrl(lnk.url)}
                    className="px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-left transition-all"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {lnk.title}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{lnk.url}</div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                  </button>
                ))}
              </div>
            </section>

            {/* 3. Giơ tay thông minh & Báo lỗi máy 1 chạm */}
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
              <h2 className="font-extrabold text-sm flex items-center gap-2 text-slate-800 dark:text-white">
                <Hand className="w-4 h-4 text-amber-500" /> Tương tác nhanh với Giáo viên
              </h2>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={!connected}
                  onClick={() => void handleSmartHand("✋ Xin hỏi bài")}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-40 ${
                    handRaised && handReason === "✋ Xin hỏi bài"
                      ? "bg-amber-500 text-white shadow"
                      : "bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100"
                  }`}
                >
                  <Hand className="w-4 h-4" />
                  {handRaised && handReason === "✋ Xin hỏi bài" ? "Đang giơ tay hỏi bài (Bấm hạ)" : "Giơ tay xin hỏi bài"}
                </button>

                <button
                  type="button"
                  disabled={!connected}
                  onClick={() => void handleSmartHand("✅ Em đã làm xong bài")}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-40 ${
                    handRaised && handReason === "✅ Em đã làm xong bài"
                      ? "bg-emerald-600 text-white shadow"
                      : "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" /> Em đã làm xong
                </button>

                <button
                  type="button"
                  disabled={!connected}
                  onClick={() => setIssueModalOpen(true)}
                  className="px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition-all disabled:opacity-40"
                >
                  <Wrench className="w-4 h-4" /> Báo lỗi máy tính
                </button>
              </div>
            </section>
          </div>

          {/* RIGHT 5 COLUMNS: Two-Way Classroom Chat & Notification History */}
          <div className="lg:col-span-5 flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden min-h-[380px]">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm">
                <MessageSquare className="w-4 h-4 text-blue-600" /> Hộp thư &amp; Hỏi đáp Giáo viên
              </div>
              <span className="text-[11px] text-slate-400">{chatHistory.length} tin</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[420px]">
              {chatHistory.length === 0 ? (
                <div className="py-14 text-center text-xs text-slate-400 space-y-1.5">
                  <MessageSquare className="w-8 h-8 mx-auto opacity-30" />
                  <p>Thông báo và yêu cầu bài tập từ Giáo viên sẽ lưu tại đây.</p>
                  <p>Em có thể nhắn hỏi riêng Giáo viên ở ô bên dưới.</p>
                </div>
              ) : (
                chatHistory.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.from === "student"
                        ? "items-end"
                        : m.from === "system"
                        ? "items-center"
                        : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                        m.from === "student"
                          ? "bg-blue-600 text-white rounded-br-sm"
                          : m.from === "system"
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px]"
                          : "bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-slate-800 dark:text-blue-100 rounded-bl-sm"
                      }`}
                    >
                      {m.from === "teacher" && (
                        <div className="text-[10px] font-bold text-blue-700 dark:text-cyan-400 mb-0.5">
                          Giáo viên • {m.time}
                        </div>
                      )}
                      <div>{m.text}</div>
                      {m.from === "student" && (
                        <div className="text-[9.5px] text-blue-200 text-right mt-0.5">{m.time}</div>
                      )}
                    </div>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2 bg-slate-50/70 dark:bg-slate-900">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handleSendChat()}
                placeholder="Nhắn hỏi riêng Giáo viên..."
                className="flex-1 px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                disabled={!connected || !chatInput.trim()}
                onClick={() => void handleSendChat()}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Gửi
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* BOTTOM STATUS BAR */}
      <footer className="flex-shrink-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5">
          <Monitor className="w-3.5 h-3.5" />
          <strong>{machineName}</strong>
          {studentName ? ` • ${studentName}` : ""} • Giữ màn hình luôn sáng (Chống ngủ đông)
        </span>
        <div className="flex items-center gap-3">
          {studentLicense?.state === "active" && (
            <span
              className="text-blue-600 dark:text-cyan-400 font-semibold"
              title={studentLicense.message}
            >
              ✓ Bản quyền (Theo Máy GV)
            </span>
          )}
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
            ✓ Tự chạy cùng Windows
          </span>
        </div>
      </footer>

      {/* Connection Settings Modal (Protected for Teacher) */}
      {showConnConfig && (
        <div
          onClick={() => setShowConnConfig(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Settings className="w-4 h-4 text-blue-600" /> Cấu hình kết nối Máy Học Sinh
              </h3>
              <button type="button" onClick={() => setShowConnConfig(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Tên máy (VD: MAY-01)
                </label>
                <input
                  value={machineName}
                  onChange={(e) => setMachineName(e.target.value)}
                  disabled={running}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Họ tên học sinh (tùy chọn)
                </label>
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  disabled={running}
                  placeholder="Để trống nếu GV đã xếp chỗ theo lớp..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-60"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    IP Giáo viên (trống = tự tìm)
                  </label>
                  <input
                    value={teacherIp}
                    onChange={(e) => setTeacherIp(e.target.value)}
                    disabled={running}
                    placeholder="Tự động trong LAN"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Mật khẩu phòng máy
                  </label>
                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    disabled={running}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConnect}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold ${
                running
                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
            >
              {running ? <PlugZap className="w-4 h-4" /> : <Plug className="w-4 h-4" />}
              {running ? "Ngắt kết nối để sửa cấu hình" : "Lưu & Kết nối phòng máy"}
            </button>
          </div>
        </div>
      )}

      {/* Hardware Issue Report Modal */}
      {issueModalOpen && (
        <div
          onClick={() => setIssueModalOpen(false)}
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2 text-rose-600">
                <AlertTriangle className="w-4 h-4" /> Báo lỗi máy tính cho Giáo viên
              </h3>
              <button type="button" onClick={() => setIssueModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {ISSUE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setIssueCategory(cat)}
                  className={`p-2.5 rounded-xl text-xs font-semibold text-left border transition-all ${
                    issueCategory === cat
                      ? "border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                      : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <input
              value={issueDetail}
              onChange={(e) => setIssueDetail(e.target.value)}
              placeholder="Mô tả thêm (nếu có)..."
              className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void handleSendIssue()}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                Gửi báo lỗi ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Gate Modal */}
      {authModal && (
        <div
          onClick={() => setAuthModal(null)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm">Xác thực mật khẩu Máy Giáo Viên</h3>
                <p className="text-[11px] text-slate-500">
                  {connected
                    ? "Mật khẩu sẽ được đối chiếu trực tiếp với Máy Giáo Viên"
                    : "Nhập mật khẩu quản trị để tiếp tục"}
                </p>
              </div>
            </div>

            <input
              type="password"
              autoFocus
              value={pwdInput}
              onChange={(e) => {
                setPwdInput(e.target.value);
                setPwdError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") void verifyAdminAction();
              }}
              placeholder="Nhập mật khẩu quản trị..."
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
            />

            {pwdError && <p className="text-xs text-rose-600 font-medium">{pwdError}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAuthModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={verifying}
                onClick={() => void verifyAdminAction()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white"
              >
                {verifying ? "Đang đối chiếu..." : "Xác nhận"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {statusToast && (
        <div className="fixed bottom-12 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl">
          {statusToast}
        </div>
      )}
    </div>
  );
};
