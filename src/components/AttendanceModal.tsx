// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Điểm danh tự động theo LAN & Điểm danh trực tiếp trên Máy Học Sinh + Sổ phòng máy

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Download,
  MonitorCheck,
  Send,
  StopCircle,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import {
  DEFAULT_SHIFTS,
  downloadCsvUtf8,
  normalizeMachineKey,
  type AttendanceRecord,
  type AttendanceStatus,
  type LabClassStore,
  type LabUsageLog,
} from "../data/classStore";
import type { StudentInfo } from "../types";

export interface StudentCheckinEvent {
  client_id: string;
  machine_name: string;
  student_name: string;
  note: string;
  time: string;
}

interface Props {
  open: boolean;
  store: LabClassStore;
  connectedStudents: StudentInfo[];
  liveCheckins: StudentCheckinEvent[];
  checkinActive: boolean;
  onStartStudentCheckin: (payload: {
    className: string;
    shift: string;
    teacherName: string;
    lessonTitle: string;
  }) => Promise<void>;
  onStopStudentCheckin: () => Promise<void>;
  onClearCheckins: () => void;
  onChangeStore: (next: LabClassStore) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const AttendanceModal: React.FC<Props> = ({
  open,
  store,
  connectedStudents,
  liveCheckins,
  checkinActive,
  onStartStudentCheckin,
  onStopStudentCheckin,
  onClearCheckins,
  onChangeStore,
  onClose,
  onNotify,
}) => {
  const [view, setView] = useState<"take" | "logs">("take");
  const [attPeriod, setAttPeriod] = useState("Tiết 1-2");
  const [attLesson, setAttLesson] = useState("Thực hành Tin học");
  const [attDeviceNote, setAttDeviceNote] = useState("Phòng máy hoạt động bình thường");
  const [attRecords, setAttRecords] = useState<AttendanceRecord[]>([]);
  const [logFilterTeacher, setLogFilterTeacher] = useState("all");

  const activeClass = useMemo(
    () =>
      store.classes.find((c) => c.id === store.activeClassId) || store.classes[0],
    [store.classes, store.activeClassId]
  );

  const activeTeacher = useMemo(
    () =>
      store.teachers.find((t) => t.id === store.activeTeacherId) || store.teachers[0],
    [store.teachers, store.activeTeacherId]
  );

  const onlineMachineKeys = useMemo(() => {
    const set = new Set<string>();
    for (const s of connectedStudents) {
      if (s.online) set.add(normalizeMachineKey(s.machine_name));
    }
    return set;
  }, [connectedStudents]);

  const checkinByMachine = useMemo(() => {
    const map = new Map<string, StudentCheckinEvent>();
    for (const c of liveCheckins) {
      map.set(normalizeMachineKey(c.machine_name), c);
    }
    return map;
  }, [liveCheckins]);

  // Auto-mark present whenever a student checks in on their PC
  useEffect(() => {
    if (liveCheckins.length === 0) return;
    setAttRecords((prev) => {
      if (prev.length === 0) return prev;
      return prev.map((r) => {
        const hit = checkinByMachine.get(normalizeMachineKey(r.machineName));
        if (hit) {
          return {
            ...r,
            status: "present",
            note: `HS tự điểm danh lúc ${hit.time}${hit.note ? ` (${hit.note})` : ""}`,
          };
        }
        return r;
      });
    });
  }, [liveCheckins, checkinByMachine]);

  if (!open || !activeClass) return null;

  const onlineCount = connectedStudents.filter((s) => s.online).length;

  const buildRecordsFromLan = () => {
    const roster =
      store.activeShift === "Cả lớp"
        ? activeClass.students
        : activeClass.students.filter(
            (s) => s.shift === store.activeShift || s.shift === "Cả lớp"
          );

    if (roster.length > 0) {
      const records: AttendanceRecord[] = roster.map((s) => {
        const key = normalizeMachineKey(s.machineName);
        const hit = checkinByMachine.get(key);
        const isOnline = key !== "" && onlineMachineKeys.has(key);
        return {
          studentId: s.id,
          studentName: hit?.student_name || s.name,
          machineName: s.machineName,
          shift: s.shift,
          status: hit || isOnline ? "present" : "unexcused",
          note: hit
            ? `HS tự điểm danh lúc ${hit.time}`
            : isOnline
            ? "Online LAN"
            : "Máy chưa bật / vắng",
        };
      });
      setAttRecords(records);
      const present = records.filter((r) => r.status === "present").length;
      onNotify(
        `Điểm danh tự động theo LAN: ${present}/${records.length} học sinh có mặt (Lớp ${activeClass.name})`
      );
      return;
    }

    // Fallback when class roster hasn't been imported yet: build directly from online PCs + checkins
    if (connectedStudents.length === 0 && liveCheckins.length === 0) {
      onNotify("Chưa có máy học sinh nào trực tuyến và lớp chưa nhập danh sách học sinh!");
      return;
    }
    const records: AttendanceRecord[] = connectedStudents.map((s) => {
      const hit = checkinByMachine.get(normalizeMachineKey(s.machine_name));
      return {
        studentId: s.id,
        studentName: hit?.student_name || s.student_name || s.machine_name,
        machineName: s.machine_name,
        shift: store.activeShift,
        status: s.online || hit ? "present" : "unexcused",
        note: hit ? `HS tự điểm danh lúc ${hit.time}` : s.online ? "Online LAN" : "Ngoại tuyến",
      };
    });
    setAttRecords(records);
    onNotify(
      `Đã điểm danh tự động từ ${records.filter((r) => r.status === "present").length} máy đang kết nối LAN!`
    );
  };

  const handleSaveLog = () => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const time = now.toTimeString().slice(0, 5);

    const records: AttendanceRecord[] =
      attRecords.length > 0
        ? attRecords
        : liveCheckins.map((c, idx) => ({
            studentId: `ck_${idx}`,
            studentName: c.student_name || c.machine_name,
            machineName: c.machine_name,
            shift: store.activeShift,
            status: "present" as AttendanceStatus,
            note: `HS tự điểm danh lúc ${c.time}${c.note ? ` (${c.note})` : ""}`,
          }));

    const presentCount = records.filter((r) => r.status === "present").length;
    const totalStudents = records.length || activeClass.students.length || onlineCount;
    const absentCount = Math.max(0, totalStudents - presentCount);

    const entry: LabUsageLog = {
      id: `log_${Date.now()}`,
      date,
      time,
      teacherName: activeTeacher?.name || "Giáo viên",
      className: activeClass.name,
      shift: store.activeShift,
      period: attPeriod.trim() || "Tiết thực hành",
      lessonTitle: attLesson.trim() || "Thực hành Tin học",
      totalStudents,
      presentCount,
      absentCount,
      deviceNote: attDeviceNote.trim() || "Bình thường",
      records,
    };

    onChangeStore({
      ...store,
      logs: [entry, ...store.logs],
    });
    onNotify(
      `Đã lưu Sổ phòng máy: Lớp ${activeClass.name} (${presentCount}/${totalStudents} có mặt)`
    );
    setView("logs");
  };

  const handleExportLogsCsv = () => {
    const rows = store.logs
      .filter((l) => logFilterTeacher === "all" || l.teacherName === logFilterTeacher)
      .map((l) => [
        l.date,
        l.time,
        l.teacherName,
        l.className,
        l.shift,
        l.period,
        l.lessonTitle,
        String(l.totalStudents),
        String(l.presentCount),
        String(l.absentCount),
        l.deviceNote,
      ]);
    downloadCsvUtf8(
      `So_Diem_Danh_Phong_May_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Ngày",
        "Giờ",
        "Giáo viên",
        "Lớp",
        "Ca / Nhóm",
        "Tiết",
        "Nội dung bài dạy",
        "Sĩ số",
        "Có mặt",
        "Vắng",
        "Tình trạng phòng máy",
      ],
      rows
    );
    onNotify(`Đã xuất ${rows.length} buổi điểm danh ra tệp Excel CSV!`);
  };

  const presentTotal = attRecords.filter((r) => r.status === "present").length;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[86vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-blue-700 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="w-5 h-5" />
            <div>
              <h3 className="font-bold text-sm">
                Điểm danh Lớp học &amp; Sổ sử dụng Phòng máy
              </h3>
              <p className="text-[11px] text-blue-100">
                GV: <strong>{activeTeacher?.name}</strong> • Lớp: <strong>{activeClass.name}</strong> ({store.activeShift}) • Online: <strong>{onlineCount} máy</strong>
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setView("take")}
              className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 ${
                view === "take"
                  ? "border-blue-600 text-blue-700 dark:text-cyan-400 bg-white dark:bg-slate-800"
                  : "border-transparent text-slate-500"
              }`}
            >
              <UserCheck className="w-4 h-4" /> Điểm danh buổi học này
            </button>
            <button
              type="button"
              onClick={() => setView("logs")}
              className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 ${
                view === "logs"
                  ? "border-blue-600 text-blue-700 dark:text-cyan-400 bg-white dark:bg-slate-800"
                  : "border-transparent text-slate-500"
              }`}
            >
              <BookOpenCheck className="w-4 h-4" /> Sổ lịch sử điểm danh ({store.logs.length})
            </button>
          </div>

          {checkinActive && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold animate-pulse mb-1">
              ● Đang mở phiếu điểm danh trên máy HS ({liveCheckins.length} máy đã xác nhận)
            </span>
          )}
        </div>

        {/* Content */}
        {view === "take" ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Session Info & Two Attendance Modes */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Lớp học</label>
                  <select
                    value={store.activeClassId}
                    onChange={(e) => {
                      onChangeStore({ ...store, activeClassId: e.target.value });
                      setAttRecords([]);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    {store.classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        Lớp {c.name} ({c.students.length} HS)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Ca / Nhóm</label>
                  <select
                    value={store.activeShift}
                    onChange={(e) =>
                      onChangeStore({ ...store, activeShift: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    {DEFAULT_SHIFTS.map((sh) => (
                      <option key={sh} value={sh}>
                        {sh}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Tiết học</label>
                  <input
                    value={attPeriod}
                    onChange={(e) => setAttPeriod(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">Bài thực hành</label>
                  <input
                    value={attLesson}
                    onChange={(e) => setAttLesson(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              {/* 2 Action Cards: Auto LAN vs Student PC Check-in */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                      <MonitorCheck className="w-4 h-4" /> Cách 1: Tự động theo mạng LAN
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Máy đang Online tự đánh dấu Có mặt ngay lập tức.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={buildRecordsFromLan}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold whitespace-nowrap"
                  >
                    Điểm danh LAN
                  </button>
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Send className="w-4 h-4" /> Cách 2: Điểm danh trên máy HS
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Hiện phiếu trên màn hình HS để các em tự xác nhận tên &amp; có mặt.
                    </div>
                  </div>
                  {checkinActive ? (
                    <button
                      type="button"
                      onClick={() => void onStopStudentCheckin()}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                    >
                      <StopCircle className="w-3.5 h-3.5" /> Đóng phiếu
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClearCheckins();
                        if (attRecords.length === 0) buildRecordsFromLan();
                        void onStartStudentCheckin({
                          className: activeClass.name,
                          shift: store.activeShift,
                          teacherName: activeTeacher?.name || "Giáo viên",
                          lessonTitle: attLesson.trim() || "Thực hành Tin học",
                        });
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap"
                    >
                      Gửi phiếu HS
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                <span className="font-semibold text-slate-500">Tình trạng thiết bị phòng máy:</span>
                <input
                  value={attDeviceNote}
                  onChange={(e) => setAttDeviceNote(e.target.value)}
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={handleSaveLog}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <BookOpenCheck className="w-4 h-4" /> Lưu vào Sổ phòng máy
                </button>
              </div>
            </div>

            {/* Live Self-Checkin Feed from Student PCs */}
            {liveCheckins.length > 0 && (
              <div className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900 space-y-2">
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Học sinh vừa tự xác nhận trên máy ({liveCheckins.length}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {liveCheckins.map((c, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold"
                    >
                      <strong className="text-emerald-700 dark:text-emerald-400">{c.machine_name}</strong>:{" "}
                      {c.student_name || "Đã xác nhận"}{" "}
                      <span className="text-slate-400">({c.time})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Attendance Roster Table */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-bold">
                  Bảng điểm danh chi tiết ({attRecords.length} học sinh)
                </span>
                {attRecords.length > 0 && (
                  <span className="font-bold text-emerald-600">
                    Có mặt: {presentTotal}/{attRecords.length} • Vắng: {attRecords.length - presentTotal}
                  </span>
                )}
              </div>

              {attRecords.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  Bấm <strong>Điểm danh LAN</strong> hoặc <strong>Gửi phiếu HS</strong> ở phía trên để bắt đầu điểm danh!
                </p>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-50/70 dark:bg-slate-900 text-slate-500">
                    <tr>
                      <th className="py-2 px-3 text-left w-10">STT</th>
                      <th className="py-2 px-3 text-left">Họ và tên</th>
                      <th className="py-2 px-3 text-left w-24">Máy</th>
                      <th className="py-2 px-3 text-left w-52">Trạng thái (bấm để đổi)</th>
                      <th className="py-2 px-3 text-left">Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {attRecords.map((r, i) => (
                      <tr key={r.studentId}>
                        <td className="py-2 px-3 text-slate-400 font-mono">{i + 1}</td>
                        <td className="py-2 px-3 font-semibold">{r.studentName}</td>
                        <td className="py-2 px-3 font-mono text-blue-600">{r.machineName}</td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-1">
                            {(
                              [
                                { s: "present", label: "Có mặt", cls: "bg-emerald-600 text-white" },
                                { s: "excused", label: "Vắng CP", cls: "bg-amber-500 text-white" },
                                { s: "unexcused", label: "Vắng KP", cls: "bg-rose-600 text-white" },
                              ] as Array<{ s: AttendanceStatus; label: string; cls: string }>
                            ).map((opt) => (
                              <button
                                key={opt.s}
                                type="button"
                                onClick={() =>
                                  setAttRecords((prev) =>
                                    prev.map((x, idx) => (idx === i ? { ...x, status: opt.s } : x))
                                  )
                                }
                                className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                                  r.status === opt.s
                                    ? opt.cls
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="py-2 px-3 text-slate-500 text-[11px]">{r.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ) : (
          /* LOGS VIEW */
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold">
                Lịch sử Sổ sử dụng phòng máy ({store.logs.length} buổi)
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={logFilterTeacher}
                  onChange={(e) => setLogFilterTeacher(e.target.value)}
                  className="px-2.5 py-1 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  <option value="all">Tất cả giáo viên</option>
                  {store.teachers.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={store.logs.length === 0}
                  onClick={handleExportLogsCsv}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Xuất Excel (.csv)
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              {store.logs.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400">
                  Chưa có nhật ký buổi thực hành nào được lưu.
                </p>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                    <tr>
                      <th className="py-2 px-3 text-left">Ngày / Giờ</th>
                      <th className="py-2 px-3 text-left">Giáo viên</th>
                      <th className="py-2 px-3 text-left">Lớp &amp; Ca</th>
                      <th className="py-2 px-3 text-left">Tiết / Bài học</th>
                      <th className="py-2 px-3 text-center">Có mặt</th>
                      <th className="py-2 px-3 text-left">Tình trạng máy</th>
                      <th className="py-2 px-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {store.logs
                      .filter((l) => logFilterTeacher === "all" || l.teacherName === logFilterTeacher)
                      .map((l) => (
                        <tr key={l.id}>
                          <td className="py-2 px-3 font-mono text-[11px]">
                            {l.date} {l.time}
                          </td>
                          <td className="py-2 px-3 font-semibold">{l.teacherName}</td>
                          <td className="py-2 px-3">
                            <strong className="text-pink-600">{l.className}</strong>{" "}
                            <span className="text-slate-400">({l.shift})</span>
                          </td>
                          <td className="py-2 px-3">
                            <strong>{l.period}</strong> — {l.lessonTitle}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 font-bold">
                              {l.presentCount}/{l.totalStudents}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-500">{l.deviceNote}</td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                onChangeStore({
                                  ...store,
                                  logs: store.logs.filter((x) => x.id !== l.id),
                                })
                              }
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
