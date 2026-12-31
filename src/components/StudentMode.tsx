// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Student Mode UI (System Tray + Server-Verified Admin Password + Auto-Connect)

import React, { useEffect, useRef, useState } from "react";
import { Hand, KeyRound, Lock, Minimize2, Monitor, Plug, PlugZap, ShieldAlert } from "lucide-react";
import { Logo } from "./Logo";
import {
  StudentActivityOverlay,
  type ExamPayload,
  type GamePayload,
} from "./StudentActivityOverlay";
import {
  checkAndInstallOnlineUpdate,
  hideToTray,
  listenEvent,
  startStudentAgent,
  stopStudentAgent,
  studentRaiseHand,
  studentSendEvent,
} from "../lib/tauri";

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
  const [broadcastImg, setBroadcastImg] = useState<string | null>(null);
  const [teacherMsg, setTeacherMsg] = useState<string | null>(null);
  const [activeExam, setActiveExam] = useState<ExamPayload | null>(null);
  const [activeGame, setActiveGame] = useState<GamePayload | null>(null);
  const broadcastWatchdogRef = useRef<number | null>(null);
  const autoStartedRef = useRef(false);

  // Password gate modal (verified directly with Teacher PC when connected!)
  const [authModal, setAuthModal] = useState<null | "teacher" | "disconnect">(null);
  const [pwdInput, setPwdInput] = useState("");
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const clearWatchdog = () => {
      if (broadcastWatchdogRef.current !== null) {
        window.clearTimeout(broadcastWatchdogRef.current);
        broadcastWatchdogRef.current = null;
      }
    };
    (async () => {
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
            setPwdError("Sai mật khẩu xác nhận từ Máy Giáo Viên! Không thể chuyển đổi.");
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
          setTeacherMsg(msg);
          setTimeout(() => setTeacherMsg(null), 9000);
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
  };

  const verifyAdminAction = async () => {
    if (!pwdInput.trim()) {
      setPwdError("Vui lòng nhập mật khẩu giáo viên!");
      return;
    }
    const action = authModal || "teacher";

    // When connected to Teacher PC, verify password directly against Teacher PC!
    if (connected) {
      setVerifying(true);
      setPwdError(null);
      await studentSendEvent("verify_admin_pwd", {
        password: pwdInput,
        action,
      });
      return;
    }

    // Offline fallback: compare against local saved adminPassword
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
    }
  };

  const handleRaiseHand = async () => {
    const next = !handRaised;
    setHandRaised(next);
    await studentRaiseHand(next);
  };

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
        <div className="fixed top-4 left-4 px-3 py-1.5 rounded-full bg-slate-900/80 text-white text-xs font-medium backdrop-blur border border-white/10">
          Lớp Học Tin • Đang xem màn hình giáo viên
        </div>
      </div>
    );
  }

  // Fullscreen Lock Overlay
  if (locked) {
    return (
      <div className="fixed inset-0 bg-slate-950 text-white flex flex-col items-center justify-center gap-4 z-50">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
          <Lock className="w-8 h-8 text-amber-400" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Màn hình đang tạm khóa</h1>
        <p className="text-slate-400 text-sm">
          Vui lòng chú ý lắng nghe hướng dẫn của giáo viên.
        </p>
        <div className="mt-6 text-xs text-slate-600">
          Lớp Học Tin • Phạm Văn Thành (thanhpv)
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <Logo size={38} subtitle="Chế độ Máy Học Sinh" />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void hideToTray()}
              title="Ẩn gọn vào khay hệ thống (System Tray)"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700"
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
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700"
              title="Cần mật khẩu xác thực với Máy Giáo Viên"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-500" /> Về GV
            </button>
          </div>
        </div>

        {inputLocked && (
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold">
            🔒 Giáo viên đang tạm khóa chuột &amp; bàn phím — Vui lòng tập trung nghe giảng!
          </div>
        )}

        {teacherMsg && (
          <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs font-medium">
            💬 <strong>Giáo viên:</strong> {teacherMsg}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Tên máy (VD: MAY-01)
            </label>
            <input
              value={machineName}
              onChange={(e) => setMachineName(e.target.value)}
              disabled={running}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Họ tên học sinh
            </label>
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Nhập họ tên của em..."
              disabled={running}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                IP Giáo viên (trống = tự tìm)
              </label>
              <input
                value={teacherIp}
                onChange={(e) => setTeacherIp(e.target.value)}
                placeholder="Tự động trong LAN"
                disabled={running}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Mật khẩu phòng máy
              </label>
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                disabled={running}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleConnect}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              running
                ? "bg-rose-600 hover:bg-rose-700 text-white"
                : "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20"
            }`}
          >
            {running ? <PlugZap className="w-4 h-4" /> : <Plug className="w-4 h-4" />}
            {running ? (connected ? "Ngắt kết nối (GV)" : "Đang tìm máy GV...") : "Kết nối lớp học"}
          </button>

          <button
            type="button"
            disabled={!running}
            onClick={handleRaiseHand}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-all disabled:opacity-40 ${
              handRaised
                ? "bg-amber-500 text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <Hand className="w-4 h-4" />
            {handRaised ? "Đã giơ tay" : "Giơ tay"}
          </button>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5" />
            {connected
              ? `Đã kết nối (${connectedTarget ?? "LAN"})`
              : running
              ? "Đang dò máy giáo viên trong LAN..."
              : "Chưa kết nối"}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
            ✓ Tự chạy cùng Windows
          </span>
        </div>
      </div>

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
              placeholder="Nhập mật khẩu chuyển đổi..."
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
    </div>
  );
};
