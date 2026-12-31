// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Student Mode UI (Zero-polling event-driven)

import React, { useEffect, useState } from "react";
import { Hand, Lock, Monitor, Plug, PlugZap, ArrowLeft } from "lucide-react";
import { Logo } from "./Logo";
import {
  listenEvent,
  startStudentAgent,
  stopStudentAgent,
  studentRaiseHand,
} from "../lib/tauri";

interface StudentModeProps {
  defaultPassphrase: string;
  defaultPort: number;
  onBackToTeacher: () => void;
}

export const StudentMode: React.FC<StudentModeProps> = ({
  defaultPassphrase,
  defaultPort,
  onBackToTeacher,
}) => {
  const [teacherIp, setTeacherIp] = useState("");
  const [machineName, setMachineName] = useState("MAY-01");
  const [studentName, setStudentName] = useState("Nguyễn Minh Anh");
  const [passphrase, setPassphrase] = useState(defaultPassphrase);
  const [running, setRunning] = useState(false);
  const [connected, setConnected] = useState(false);
  const [locked, setLocked] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [broadcastImg, setBroadcastImg] = useState<string | null>(null);
  const [teacherMsg, setTeacherMsg] = useState<string | null>(null);

  useEffect(() => {
    const cleanups: Array<() => void> = [];
    (async () => {
      cleanups.push(
        await listenEvent<{ connected: boolean }>("student-status", (s) => {
          setConnected(s.connected);
        })
      );
      cleanups.push(
        await listenEvent<string>("broadcast-frame", (b64) => {
          setBroadcastImg(b64);
        })
      );
      cleanups.push(
        await listenEvent("broadcast-stop", () => {
          setBroadcastImg(null);
        })
      );
      cleanups.push(
        await listenEvent<boolean>("student-lock", (on) => {
          setLocked(on);
        })
      );
      cleanups.push(
        await listenEvent<string>("teacher-message", (msg) => {
          setTeacherMsg(msg);
          setTimeout(() => setTeacherMsg(null), 8000);
        })
      );
    })();
    return () => cleanups.forEach((fn) => fn());
  }, []);

  const handleToggleConnect = async () => {
    if (running) {
      await stopStudentAgent();
      setRunning(false);
      setConnected(false);
      setBroadcastImg(null);
      return;
    }
    await startStudentAgent({
      teacherIp,
      port: defaultPort,
      passphrase,
      machineName,
      studentName,
    });
    setRunning(true);
  };

  const handleRaiseHand = async () => {
    const next = !handRaised;
    setHandRaised(next);
    await studentRaiseHand(next);
  };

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
        <div className="mt-6 text-xs text-slate-600">Lớp Học Tin • © 2026 thanhpv</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <Logo size={40} subtitle="Chế độ Máy Học Sinh" />
          <button
            type="button"
            onClick={onBackToTeacher}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Về Giáo viên
          </button>
        </div>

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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Họ tên học sinh
            </label>
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              disabled={running}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Mã phòng máy
              </label>
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                disabled={running}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleToggleConnect}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              running
                ? "bg-rose-600 hover:bg-rose-700 text-white"
                : "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20"
            }`}
          >
            {running ? <PlugZap className="w-4 h-4" /> : <Plug className="w-4 h-4" />}
            {running ? (connected ? "Ngắt kết nối" : "Đang tìm máy GV...") : "Kết nối lớp học"}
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
            {connected ? "Đã kết nối phòng máy" : "Chưa kết nối"}
          </span>
          <span>© 2026 thanhpv</span>
        </div>
      </div>
    </div>
  );
};
