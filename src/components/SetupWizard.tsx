// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — First-Run Setup Wizard (Teacher vs Student Selection)

import React, { useState } from "react";
import { CheckCircle2, GraduationCap, KeyRound, Laptop, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";

interface SetupWizardProps {
  defaultHostname: string;
  onCompleteTeacher: (cfg: {
    teacher_name: string;
    passphrase: string;
    admin_password: string;
  }) => void;
  onCompleteStudent: (cfg: {
    machine_name: string;
    student_name: string;
    passphrase: string;
    teacher_ip: string;
  }) => void;
}

export const SetupWizard: React.FC<SetupWizardProps> = ({
  defaultHostname,
  onCompleteTeacher,
  onCompleteStudent,
}) => {
  const [choice, setChoice] = useState<"choose" | "teacher" | "student">("choose");

  // Teacher fields
  const [teacherName, setTeacherName] = useState("Phòng Tin Học 01");
  const [roomPass, setRoomPass] = useState("LopHocTin@2026");
  const [adminPass, setAdminPass] = useState("LopHocTin@2026");

  // Student fields
  const [machineName, setMachineName] = useState(defaultHostname || "MAY-01");
  const [studentName, setStudentName] = useState("");
  const [studentRoomPass, setStudentRoomPass] = useState("LopHocTin@2026");
  const [teacherIp, setTeacherIp] = useState("");

  return (
    <div className="min-h-screen w-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 via-blue-50/40 to-cyan-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 relative overflow-hidden">
      {/* Subtle Dong Son watermark */}
      <img
        src="/dongson-watermark.png"
        alt=""
        className="pointer-events-none fixed w-[520px] h-[520px] object-contain opacity-[0.12] select-none"
      />

      <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 shadow-2xl p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Logo size={46} subtitle="Thiết lập vai trò máy tính lần đầu" />
          <div className="text-right text-[11px] text-slate-500">
            <div className="font-bold text-blue-700 dark:text-cyan-400">Phạm Văn Thành (thanhpv)</div>
            <div>Zalo: 0962999920 • Cty CP Mía Đường Lam Sơn</div>
          </div>
        </div>

        {choice === "choose" && (
          <div className="space-y-5">
            <div className="text-center space-y-1">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Chọn vai trò cho máy tính này
              </h1>
              <p className="text-xs text-slate-500">
                Chọn đúng vai trò cài đặt. Máy Học Sinh sẽ chỉ hiển thị giao diện kết nối gọn nhẹ và tự ẩn vào khay hệ thống.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setChoice("teacher")}
                className="group text-left p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/20">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-extrabold text-base text-slate-900 dark:text-white">
                    Máy Giáo Viên
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Đầy đủ toàn bộ tính năng quản lý phòng máy, giám sát HD, trình chiếu, tài liệu - bài tập, soạn giáo án AI, đề CV 7991 & kho trò chơi.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setChoice("student")}
                className="group text-left p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 transition-all space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/20">
                  <Laptop className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-extrabold text-base text-slate-900 dark:text-white">
                    Máy Học Sinh
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Chỉ cài giao diện kết nối Học sinh gọn nhẹ, tự động ẩn vào khay hệ thống và tự bật lên khi Giáo viên phát bài / trình chiếu / trò chơi.
                  </p>
                </div>
              </button>
            </div>
          </div>
        )}

        {choice === "teacher" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-bold text-sm">
              <ShieldCheck className="w-5 h-5" /> Xác nhận & Thiết lập Máy Giáo Viên
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Tên phòng máy
                </label>
                <input
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Mật khẩu phòng máy (máy HS nhập để kết nối)
                  </label>
                  <input
                    type="text"
                    value={roomPass}
                    onChange={(e) => setRoomPass(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Mật khẩu chuyển đổi (Học sinh → Giáo viên)
                  </label>
                  <input
                    type="text"
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setChoice("choose")}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800"
              >
                ← Quay lại
              </button>
              <button
                type="button"
                onClick={() =>
                  onCompleteTeacher({
                    teacher_name: teacherName.trim() || "Phòng Tin Học 01",
                    passphrase: roomPass.trim() || "LopHocTin@2026",
                    admin_password: adminPass.trim() || roomPass.trim() || "LopHocTin@2026",
                  })
                }
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/20"
              >
                <CheckCircle2 className="w-4 h-4" /> Xác nhận đây là Máy Giáo Viên
              </button>
            </div>
          </div>
        )}

        {choice === "student" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
              <KeyRound className="w-5 h-5" /> Thiết lập Máy Học Sinh
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Tên máy (VD: MAY-01)
                </label>
                <input
                  value={machineName}
                  onChange={(e) => setMachineName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Họ tên học sinh (có thể để trống)
                </label>
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Nhập họ tên..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Mật khẩu phòng máy (do Giáo viên cung cấp)
                </label>
                <input
                  type="password"
                  value={studentRoomPass}
                  onChange={(e) => setStudentRoomPass(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  IP Máy Giáo Viên (trống = tự tìm LAN)
                </label>
                <input
                  value={teacherIp}
                  onChange={(e) => setTeacherIp(e.target.value)}
                  placeholder="Tự động dò tìm"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setChoice("choose")}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800"
              >
                ← Quay lại
              </button>
              <button
                type="button"
                onClick={() =>
                  onCompleteStudent({
                    machine_name: machineName.trim() || "MAY-01",
                    student_name: studentName.trim(),
                    passphrase: studentRoomPass.trim() || "LopHocTin@2026",
                    teacher_ip: teacherIp.trim(),
                  })
                }
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/20"
              >
                <CheckCircle2 className="w-4 h-4" /> Xác nhận & Kết nối Máy Học Sinh
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
