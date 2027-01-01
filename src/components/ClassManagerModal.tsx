// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Quản lý Lớp học, Nhiều Giáo viên, Chia ca/nhóm, Điểm danh & Sổ phòng máy

import React, { useMemo, useRef, useState } from "react";
import {
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Layers,
  Monitor,
  Plus,
  Save,
  Split,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  DEFAULT_SHIFTS,
  downloadCsvUtf8,
  formatMachineName,
  normalizeMachineKey,
  parseStudentLines,
  type AttendanceRecord,
  type AttendanceStatus,
  type ClassStudent,
  type LabClass,
  type LabClassStore,
  type LabUsageLog,
} from "../data/classStore";
import type { StudentInfo } from "../types";

type SubTab = "classes" | "attendance" | "teachers" | "backup";

interface Props {
  open: boolean;
  initialTab?: SubTab;
  store: LabClassStore;
  connectedStudents: StudentInfo[];
  onChangeStore: (next: LabClassStore) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const ClassManagerModal: React.FC<Props> = ({
  open,
  initialTab = "classes",
  store,
  connectedStudents,
  onChangeStore,
  onClose,
  onNotify,
}) => {
  const [tab, setTab] = useState<SubTab>(initialTab);
  const [filterTeacherId, setFilterTeacherId] = useState<string>("all");
  const [selectedClassId, setSelectedClassId] = useState<string>(store.activeClassId);
  const [shiftFilter, setShiftFilter] = useState<string>("all");

  // Add class form
  const [newClassName, setNewClassName] = useState("");
  const [newClassGrade, setNewClassGrade] = useState("Khối 6");

  // Add single student form
  const [newStuName, setNewStuName] = useState("");
  const [newStuMachine, setNewStuMachine] = useState("");
  const [newStuShift, setNewStuShift] = useState("Cả lớp");

  // Paste from Excel
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteShift, setPasteShift] = useState("Cả lớp");

  // Auto assign seats & split shift controls
  const [machinePrefix, setMachinePrefix] = useState("MAY-");
  const [splitParts, setSplitParts] = useState<2 | 3>(2);
  const [splitMode, setSplitMode] = useState<"ca" | "nhom">("ca");

  // Attendance state
  const [attPeriod, setAttPeriod] = useState("Tiết 1-2");
  const [attLesson, setAttLesson] = useState("");
  const [attDeviceNote, setAttDeviceNote] = useState("Phòng máy hoạt động bình thường");
  const [attRecords, setAttRecords] = useState<AttendanceRecord[]>([]);
  const [logFilterTeacher, setLogFilterTeacher] = useState("all");

  // Add teacher form
  const [newTeacherName, setNewTeacherName] = useState("");
  const [newTeacherSubject, setNewTeacherSubject] = useState("Tin học");
  const [newTeacherNote, setNewTeacherNote] = useState("");

  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const selectedClass = useMemo(
    () =>
      store.classes.find((c) => c.id === selectedClassId) ||
      store.classes.find((c) => c.id === store.activeClassId) ||
      store.classes[0],
    [store.classes, selectedClassId, store.activeClassId]
  );

  const activeTeacher = useMemo(
    () => store.teachers.find((t) => t.id === store.activeTeacherId) || store.teachers[0],
    [store.teachers, store.activeTeacherId]
  );

  const visibleClasses = useMemo(() => {
    if (filterTeacherId === "all") return store.classes;
    return store.classes.filter((c) => c.teacherId === filterTeacherId);
  }, [store.classes, filterTeacherId]);

  const filteredClassStudents = useMemo(() => {
    if (!selectedClass) return [];
    if (shiftFilter === "all") return selectedClass.students;
    return selectedClass.students.filter((s) => s.shift === shiftFilter);
  }, [selectedClass, shiftFilter]);

  const onlineMachineKeys = useMemo(() => {
    const set = new Set<string>();
    for (const s of connectedStudents) {
      if (s.online) set.add(normalizeMachineKey(s.machine_name));
    }
    return set;
  }, [connectedStudents]);

  if (!open) return null;

  const updateClass = (classId: string, updater: (cls: LabClass) => LabClass) => {
    onChangeStore({
      ...store,
      classes: store.classes.map((c) => (c.id === classId ? updater(c) : c)),
    });
  };

  const handleAddClass = () => {
    const name = newClassName.trim();
    if (!name) return;
    if (store.classes.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      onNotify(`Lớp "${name}" đã tồn tại!`);
      return;
    }
    const id = `cls_${Date.now()}`;
    const teacherId =
      filterTeacherId !== "all" ? filterTeacherId : store.activeTeacherId || store.teachers[0].id;
    const newCls: LabClass = {
      id,
      name,
      grade: newClassGrade,
      teacherId,
      shifts: ["Cả lớp", "Ca 1", "Ca 2"],
      students: [],
      note: "",
    };
    onChangeStore({
      ...store,
      classes: [...store.classes, newCls],
    });
    setSelectedClassId(id);
    setNewClassName("");
    onNotify(`Đã thêm lớp ${name}`);
  };

  const handleDeleteClass = (cls: LabClass) => {
    if (store.classes.length <= 1) {
      onNotify("Cần giữ lại ít nhất 1 lớp học!");
      return;
    }
    if (!window.confirm(`Xóa lớp ${cls.name} và toàn bộ danh sách ${cls.students.length} học sinh?`)) {
      return;
    }
    const nextClasses = store.classes.filter((c) => c.id !== cls.id);
    const nextActiveId = store.activeClassId === cls.id ? nextClasses[0].id : store.activeClassId;
    onChangeStore({
      ...store,
      classes: nextClasses,
      activeClassId: nextActiveId,
    });
    if (selectedClassId === cls.id) setSelectedClassId(nextClasses[0].id);
    onNotify(`Đã xóa lớp ${cls.name}`);
  };

  const handleAddSingleStudent = () => {
    if (!selectedClass || !newStuName.trim()) return;
    const nextStt = selectedClass.students.length + 1;
    const item: ClassStudent = {
      id: `hs_${Date.now()}_${nextStt}`,
      stt: nextStt,
      name: newStuName.trim(),
      machineName: newStuMachine.trim() || formatMachineName(machinePrefix, nextStt),
      shift: newStuShift,
      note: "",
    };
    updateClass(selectedClass.id, (c) => ({
      ...c,
      students: [...c.students, item],
    }));
    setNewStuName("");
    setNewStuMachine("");
  };

  const handleImportPaste = () => {
    if (!selectedClass || !pasteText.trim()) return;
    const parsed = parseStudentLines(pasteText, selectedClass.students.length + 1, pasteShift);
    if (parsed.length === 0) {
      onNotify("Không đọc được tên học sinh nào từ nội dung dán!");
      return;
    }
    updateClass(selectedClass.id, (c) => ({
      ...c,
      students: [...c.students, ...parsed],
    }));
    setPasteText("");
    setPasteOpen(false);
    onNotify(`Đã nhập ${parsed.length} học sinh vào lớp ${selectedClass.name}`);
  };

  const handleImportCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedClass) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const parsed = parseStudentLines(text, selectedClass.students.length + 1, "Cả lớp");
      if (parsed.length === 0) {
        onNotify("Tệp CSV không có dữ liệu học sinh hợp lệ!");
        return;
      }
      updateClass(selectedClass.id, (c) => ({
        ...c,
        students: [...c.students, ...parsed],
      }));
      onNotify(`Đã nhập ${parsed.length} học sinh từ tệp ${file.name}`);
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  const handleAutoAssignMachines = (perMachine: 1 | 2) => {
    if (!selectedClass || selectedClass.students.length === 0) {
      onNotify("Lớp chưa có học sinh để xếp máy!");
      return;
    }
    // Assign independently per shift so Ca 1 & Ca 2 both start from MAY-01
    const counters = new Map<string, number>();
    const updated = selectedClass.students.map((s) => {
      const count = counters.get(s.shift) || 0;
      const machineIdx = Math.floor(count / perMachine) + 1;
      counters.set(s.shift, count + 1);
      return {
        ...s,
        machineName: formatMachineName(machinePrefix, machineIdx),
      };
    });
    updateClass(selectedClass.id, (c) => ({ ...c, students: updated }));
    onNotify(
      `Đã tự động xếp máy (${perMachine} HS / máy, tiền tố ${machinePrefix}) cho lớp ${selectedClass.name}`
    );
  };

  const handleAutoSplitShifts = () => {
    if (!selectedClass || selectedClass.students.length === 0) {
      onNotify("Lớp chưa có học sinh để chia ca/nhóm!");
      return;
    }
    const labels =
      splitMode === "ca"
        ? splitParts === 2
          ? ["Ca 1", "Ca 2"]
          : ["Ca 1", "Ca 2", "Ca 3"]
        : splitParts === 2
        ? ["Nhóm 1", "Nhóm 2"]
        : ["Nhóm 1", "Nhóm 2", "Nhóm 3"];

    const total = selectedClass.students.length;
    const chunkSize = Math.ceil(total / labels.length);
    const counters = new Map<string, number>();

    const updated = selectedClass.students.map((s, idx) => {
      const groupIdx = Math.min(Math.floor(idx / chunkSize), labels.length - 1);
      const shiftLabel = labels[groupIdx];
      const pos = (counters.get(shiftLabel) || 0) + 1;
      counters.set(shiftLabel, pos);
      return {
        ...s,
        shift: shiftLabel,
        machineName: formatMachineName(machinePrefix, pos),
      };
    });

    const nextShifts = Array.from(new Set(["Cả lớp", ...labels]));
    updateClass(selectedClass.id, (c) => ({
      ...c,
      shifts: nextShifts,
      students: updated,
    }));
    onNotify(
      `Đã chia lớp ${selectedClass.name} thành ${labels.join(", ")} và tự đánh số máy từ ${machinePrefix}01!`
    );
  };

  const handleExportClassCsv = () => {
    if (!selectedClass) return;
    downloadCsvUtf8(
      `DanhSach_Lop_${selectedClass.name}.csv`,
      ["STT", "Họ và tên", "Ca / Nhóm", "Máy ngồi", "Ghi chú"],
      selectedClass.students.map((s, i) => [
        String(i + 1),
        s.name,
        s.shift,
        s.machineName,
        s.note || "",
      ])
    );
    onNotify(`Đã xuất danh sách lớp ${selectedClass.name} ra tệp Excel CSV`);
  };

  // Attendance helpers
  const buildAttendanceFromLan = () => {
    if (!selectedClass) return;
    const targetStudents =
      store.activeShift === "Cả lớp"
        ? selectedClass.students
        : selectedClass.students.filter(
            (s) => s.shift === store.activeShift || s.shift === "Cả lớp"
          );

    if (targetStudents.length === 0) {
      onNotify(
        `Lớp ${selectedClass.name} (${store.activeShift}) chưa có học sinh. Hãy thêm học sinh ở tab Lớp học trước!`
      );
      return;
    }

    const records: AttendanceRecord[] = targetStudents.map((s) => {
      const isOnline =
        s.machineName.trim() !== "" && onlineMachineKeys.has(normalizeMachineKey(s.machineName));
      return {
        studentId: s.id,
        studentName: s.name,
        machineName: s.machineName,
        shift: s.shift,
        status: isOnline ? "present" : "unexcused",
        note: isOnline ? "" : "Máy chưa kết nối",
      };
    });
    setAttRecords(records);
    const present = records.filter((r) => r.status === "present").length;
    onNotify(
      `Đã điểm danh tự động từ LAN: ${present}/${records.length} học sinh có mặt (${selectedClass.name} - ${store.activeShift})`
    );
  };

  const handleSaveUsageLog = () => {
    if (!selectedClass) return;
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const time = now.toTimeString().slice(0, 5);
    const records = attRecords;
    const presentCount = records.filter((r) => r.status === "present").length;
    const absentCount = records.length - presentCount;

    const entry: LabUsageLog = {
      id: `log_${Date.now()}`,
      date,
      time,
      teacherName: activeTeacher?.name || "Giáo viên",
      className: selectedClass.name,
      shift: store.activeShift,
      period: attPeriod.trim() || "Tiết thực hành",
      lessonTitle: attLesson.trim() || "Thực hành Tin học",
      totalStudents: records.length || selectedClass.students.length,
      presentCount,
      absentCount,
      deviceNote: attDeviceNote.trim() || "Bình thường",
      records,
    };

    onChangeStore({
      ...store,
      logs: [entry, ...store.logs],
    });
    onNotify(`Đã lưu sổ sử dụng phòng máy: Lớp ${selectedClass.name} (${store.activeShift})`);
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
      `So_Su_Dung_Phong_May_${new Date().toISOString().slice(0, 10)}.csv`,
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
    onNotify(`Đã xuất ${rows.length} dòng Sổ sử dụng phòng máy ra Excel CSV`);
  };

  // Teacher helpers
  const handleAddTeacher = () => {
    const name = newTeacherName.trim();
    if (!name) return;
    const id = `gv_${Date.now()}`;
    onChangeStore({
      ...store,
      teachers: [
        ...store.teachers,
        {
          id,
          name,
          subject: newTeacherSubject.trim() || "Tin học",
          note: newTeacherNote.trim(),
        },
      ],
    });
    setNewTeacherName("");
    setNewTeacherNote("");
    onNotify(`Đã thêm giáo viên "${name}" dùng chung phòng máy`);
  };

  const handleExportBackupJson = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `LopHocTin_DuLieuLop_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify("Đã xuất tệp sao lưu toàn bộ dữ liệu lớp học & giáo viên!");
  };

  const handleImportBackupJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "")) as LabClassStore;
        if (!Array.isArray(parsed.teachers) || !Array.isArray(parsed.classes)) {
          throw new Error("Cấu trúc tệp sao lưu không hợp lệ");
        }
        onChangeStore(parsed);
        onNotify(`Đã khôi phục ${parsed.classes.length} lớp học & ${parsed.teachers.length} giáo viên!`);
      } catch (err) {
        onNotify(`Lỗi đọc tệp sao lưu: ${String(err)}`);
      }
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[88vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-pink-500/10 text-pink-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Quản lý Lớp học, Chia ca thực hành & Nhiều Giáo viên dùng chung phòng máy
              </h3>
              <p className="text-[11px] text-slate-500">
                GV đang trực: <strong className="text-blue-700 dark:text-cyan-400">{activeTeacher?.name}</strong> •{" "}
                Lớp đang dạy: <strong className="text-pink-600">{store.classes.find((c) => c.id === store.activeClassId)?.name}</strong> ({store.activeShift}) •{" "}
                Tổng: <strong>{store.classes.length} lớp</strong> / <strong>{store.teachers.length} GV</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-5 pt-2 flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          {[
            { id: "classes" as SubTab, label: "1. Lớp học, Học sinh & Chia ca", icon: Layers },
            { id: "attendance" as SubTab, label: "2. Điểm danh & Sổ phòng máy", icon: ClipboardCheck },
            { id: "teachers" as SubTab, label: "3. Giáo viên dùng chung phòng", icon: UserCheck },
            { id: "backup" as SubTab, label: "4. Sao lưu / Khôi phục", icon: Save },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  tab === t.id
                    ? "border-pink-600 text-pink-700 dark:text-pink-400 bg-pink-50/50 dark:bg-slate-800/60"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* TAB 1: CLASSES & STUDENTS & SHIFTS */}
          {tab === "classes" && (
            <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
              {/* Left Sidebar: Class List */}
              <div className="md:col-span-4 lg:col-span-3 border-r border-slate-200 dark:border-slate-800 p-3 flex flex-col gap-2.5 overflow-y-auto bg-slate-50/60 dark:bg-slate-950/30">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500">Lọc theo Giáo viên</label>
                  <select
                    value={filterTeacherId}
                    onChange={(e) => setFilterTeacherId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="all">Tất cả giáo viên ({store.classes.length} lớp)</option>
                    {store.teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({store.classes.filter((c) => c.teacherId === t.id).length} lớp)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Add new class */}
                <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Thêm lớp học mới
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddClass()}
                      placeholder="VD: 6A3, 10A2..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                    <select
                      value={newClassGrade}
                      onChange={(e) => setNewClassGrade(e.target.value)}
                      className="w-20 px-1.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      {["Khối 3", "Khối 4", "Khối 5", "Khối 6", "Khối 7", "Khối 8", "Khối 9", "Khối 10", "Khối 11", "Khối 12"].map(
                        (g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddClass}
                    className="w-full py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm lớp mới
                  </button>
                </div>

                {/* Classes list */}
                <div className="flex-1 space-y-1.5 overflow-y-auto">
                  {visibleClasses.map((cls) => {
                    const gv = store.teachers.find((t) => t.id === cls.teacherId);
                    const isSelected = selectedClass?.id === cls.id;
                    const isActive = store.activeClassId === cls.id;
                    return (
                      <div
                        key={cls.id}
                        onClick={() => {
                          setSelectedClassId(cls.id);
                          setShiftFilter("all");
                        }}
                        className={`p-2.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          isSelected
                            ? "border-pink-500 bg-pink-50 dark:bg-pink-950/30 shadow-sm"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs">Lớp {cls.name}</span>
                            {isActive && (
                              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[9.5px] font-bold">
                                Đang dạy
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-slate-500 truncate">
                            {cls.grade} • {cls.students.length} HS • GV: {gv?.name || "Chưa gán"}
                          </div>
                        </div>
                        {store.classes.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClass(cls);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            title="Xóa lớp"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Workspace: Selected Class Details & Students */}
              {selectedClass && (
                <div className="md:col-span-8 lg:col-span-9 p-4 flex flex-col gap-3 overflow-y-auto">
                  {/* Class Info Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-pink-700 dark:text-pink-400">
                        Lớp {selectedClass.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                        {selectedClass.students.length} học sinh
                      </span>
                      <select
                        value={selectedClass.teacherId}
                        onChange={(e) =>
                          updateClass(selectedClass.id, (c) => ({ ...c, teacherId: e.target.value }))
                        }
                        className="px-2.5 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        title="Giáo viên phụ trách lớp này"
                      >
                        {store.teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            GV phụ trách: {t.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onChangeStore({
                          ...store,
                          activeClassId: selectedClass.id,
                          activeTeacherId: selectedClass.teacherId || store.activeTeacherId,
                          activeShift: "Cả lớp",
                        });
                        onNotify(`Đã chuyển phòng máy sang dạy Lớp ${selectedClass.name}!`);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Chọn dạy lớp này ngay
                    </button>
                  </div>

                  {/* Quick Tools: Excel Paste, CSV, Split Shift, Auto Seat */}
                  <div className="flex flex-wrap items-center gap-2 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setPasteOpen((v) => !v)}
                      className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" /> Dán từ Excel
                    </button>

                    <button
                      type="button"
                      onClick={() => csvInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-xs font-bold flex items-center gap-1"
                    >
                      <Upload className="w-3.5 h-3.5" /> Nhập CSV
                    </button>
                    <input
                      ref={csvInputRef}
                      type="file"
                      accept=".csv,.txt"
                      className="hidden"
                      onChange={handleImportCsvFile}
                    />

                    <div className="h-5 w-px bg-slate-300 dark:bg-slate-700 mx-0.5" />

                    {/* Machine Prefix + Auto Seat */}
                    <div className="flex items-center gap-1 text-xs">
                      <span className="text-slate-500">Tiền tố máy:</span>
                      <input
                        value={machinePrefix}
                        onChange={(e) => setMachinePrefix(e.target.value)}
                        className="w-16 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAutoAssignMachines(1)}
                        className="px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 font-bold"
                        title="Xếp 1 học sinh mỗi máy theo từng ca"
                      >
                        Xếp 1 HS/máy
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAutoAssignMachines(2)}
                        className="px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 font-bold"
                        title="Xếp 2 học sinh ngồi chung 1 máy"
                      >
                        Xếp 2 HS/máy
                      </button>
                    </div>

                    <div className="h-5 w-px bg-slate-300 dark:bg-slate-700 mx-0.5" />

                    {/* Auto Split Shift / Group */}
                    <div className="flex items-center gap-1 text-xs">
                      <select
                        value={splitMode}
                        onChange={(e) => setSplitMode(e.target.value as "ca" | "nhom")}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                      >
                        <option value="ca">Chia Ca</option>
                        <option value="nhom">Chia Nhóm</option>
                      </select>
                      <select
                        value={splitParts}
                        onChange={(e) => setSplitParts(Number(e.target.value) as 2 | 3)}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                      >
                        <option value={2}>2 phần</option>
                        <option value={3}>3 phần</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleAutoSplitShifts}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1"
                      >
                        <Split className="w-3.5 h-3.5" /> Chia tự động
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportClassCsv}
                      className="ml-auto px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-bold flex items-center gap-1"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel
                    </button>
                  </div>

                  {/* Paste from Excel Box */}
                  {pasteOpen && (
                    <div className="p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-blue-800 dark:text-blue-300">
                          Dán danh sách học sinh từ Excel / SMAS / VnEdu (mỗi dòng 1 học sinh, có thể kèm cột Máy ngồi)
                        </span>
                        <select
                          value={pasteShift}
                          onChange={(e) => setPasteShift(e.target.value)}
                          className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          {DEFAULT_SHIFTS.map((sh) => (
                            <option key={sh} value={sh}>
                              Gán vào: {sh}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        rows={4}
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                        placeholder={"Nguyễn Văn An\nTrần Thị Bình\nLê Minh Cường\n..."}
                        className="w-full p-2.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 font-sans"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setPasteOpen(false)}
                          className="px-3 py-1.5 rounded-lg text-xs bg-slate-200 dark:bg-slate-800 font-semibold"
                        >
                          Đóng
                        </button>
                        <button
                          type="button"
                          onClick={handleImportPaste}
                          className="px-4 py-1.5 rounded-lg text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold"
                        >
                          Thêm vào lớp {selectedClass.name}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Shift filter tabs + Add 1 student */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 flex-wrap text-xs">
                      <span className="text-slate-500 font-semibold mr-1">Lọc Ca/Nhóm:</span>
                      {["all", ...DEFAULT_SHIFTS].map((sh) => {
                        const cnt =
                          sh === "all"
                            ? selectedClass.students.length
                            : selectedClass.students.filter((s) => s.shift === sh).length;
                        if (sh !== "all" && cnt === 0) return null;
                        return (
                          <button
                            key={sh}
                            type="button"
                            onClick={() => setShiftFilter(sh)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                              shiftFilter === sh
                                ? "bg-pink-600 text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                            }`}
                          >
                            {sh === "all" ? `Tất cả (${cnt})` : `${sh} (${cnt})`}
                          </button>
                        );
                      })}
                    </div>

                    {/* Quick add 1 student */}
                    <div className="flex items-center gap-1.5">
                      <input
                        value={newStuName}
                        onChange={(e) => setNewStuName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleAddSingleStudent()}
                        placeholder="Họ tên học sinh..."
                        className="w-40 px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                      <input
                        value={newStuMachine}
                        onChange={(e) => setNewStuMachine(e.target.value)}
                        placeholder="MAY-01"
                        className="w-20 px-2 py-1.5 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                      <select
                        value={newStuShift}
                        onChange={(e) => setNewStuShift(e.target.value)}
                        className="px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        {DEFAULT_SHIFTS.map((sh) => (
                          <option key={sh} value={sh}>
                            {sh}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddSingleStudent}
                        className="px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Thêm
                      </button>
                    </div>
                  </div>

                  {/* Students Table */}
                  <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    {filteredClassStudents.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                        <Monitor className="w-8 h-8 mx-auto opacity-40" />
                        <p>
                          Chưa có học sinh nào trong danh sách này. Hãy bấm <strong>Dán từ Excel</strong> hoặc{" "}
                          <strong>Nhập CSV</strong> để thêm nhanh cả lớp!
                        </p>
                      </div>
                    ) : (
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 sticky top-0">
                          <tr>
                            <th className="py-2 px-2.5 text-left w-10">STT</th>
                            <th className="py-2 px-2.5 text-left">Họ và tên học sinh</th>
                            <th className="py-2 px-2.5 text-left w-28">Ca / Nhóm</th>
                            <th className="py-2 px-2.5 text-left w-28">Máy ngồi</th>
                            <th className="py-2 px-2.5 text-left">Ghi chú</th>
                            <th className="py-2 px-2 text-center w-10">Xóa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {filteredClassStudents.map((stu, idx) => (
                            <tr key={stu.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="py-1.5 px-2.5 text-slate-400 font-mono">{idx + 1}</td>
                              <td className="py-1.5 px-2.5">
                                <input
                                  value={stu.name}
                                  onChange={(e) =>
                                    updateClass(selectedClass.id, (c) => ({
                                      ...c,
                                      students: c.students.map((x) =>
                                        x.id === stu.id ? { ...x, name: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  className="w-full bg-transparent font-semibold outline-none focus:bg-white dark:focus:bg-slate-900 px-1.5 py-0.5 rounded"
                                />
                              </td>
                              <td className="py-1.5 px-2.5">
                                <select
                                  value={stu.shift}
                                  onChange={(e) =>
                                    updateClass(selectedClass.id, (c) => ({
                                      ...c,
                                      students: c.students.map((x) =>
                                        x.id === stu.id ? { ...x, shift: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
                                >
                                  {DEFAULT_SHIFTS.map((sh) => (
                                    <option key={sh} value={sh}>
                                      {sh}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-1.5 px-2.5">
                                <input
                                  value={stu.machineName}
                                  onChange={(e) =>
                                    updateClass(selectedClass.id, (c) => ({
                                      ...c,
                                      students: c.students.map((x) =>
                                        x.id === stu.id ? { ...x, machineName: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  placeholder="MAY-01"
                                  className="w-24 px-2 py-0.5 rounded-lg font-mono text-[11px] bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-cyan-300 border border-blue-200/70 dark:border-blue-800"
                                />
                              </td>
                              <td className="py-1.5 px-2.5">
                                <input
                                  value={stu.note}
                                  onChange={(e) =>
                                    updateClass(selectedClass.id, (c) => ({
                                      ...c,
                                      students: c.students.map((x) =>
                                        x.id === stu.id ? { ...x, note: e.target.value } : x
                                      ),
                                    }))
                                  }
                                  placeholder="..."
                                  className="w-full bg-transparent text-slate-500 outline-none px-1.5 py-0.5 rounded"
                                />
                              </td>
                              <td className="py-1.5 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateClass(selectedClass.id, (c) => ({
                                      ...c,
                                      students: c.students.filter((x) => x.id !== stu.id),
                                    }))
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-600"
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
          )}

          {/* TAB 2: ATTENDANCE & LAB USAGE LOG */}
          {tab === "attendance" && selectedClass && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold">Lớp:</span>
                    <select
                      value={selectedClass.id}
                      onChange={(e) => {
                        setSelectedClassId(e.target.value);
                        setAttRecords([]);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
                    >
                      {store.classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          Lớp {c.name} ({c.students.length} HS)
                        </option>
                      ))}
                    </select>
                    <span className="font-bold">Ca/Nhóm:</span>
                    <select
                      value={store.activeShift}
                      onChange={(e) =>
                        onChangeStore({ ...store, activeShift: e.target.value })
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold"
                    >
                      {DEFAULT_SHIFTS.map((sh) => (
                        <option key={sh} value={sh}>
                          {sh}
                        </option>
                      ))}
                    </select>
                    <input
                      value={attPeriod}
                      onChange={(e) => setAttPeriod(e.target.value)}
                      placeholder="Tiết (VD: Tiết 1-2)"
                      className="w-28 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                    <input
                      value={attLesson}
                      onChange={(e) => setAttLesson(e.target.value)}
                      placeholder="Tên bài thực hành..."
                      className="w-52 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={buildAttendanceFromLan}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <ClipboardCheck className="w-4 h-4" /> Điểm danh tự động theo LAN
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveUsageLog}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <BookOpenCheck className="w-4 h-4" /> Lưu vào Sổ phòng máy
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-500 whitespace-nowrap">
                    Tình trạng thiết bị phòng máy:
                  </span>
                  <input
                    value={attDeviceNote}
                    onChange={(e) => setAttDeviceNote(e.target.value)}
                    placeholder="VD: Bình thường / MAY-04 hỏng chuột..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                {attRecords.length > 0 && (
                  <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 sticky top-0">
                        <tr>
                          <th className="py-1.5 px-2.5 text-left">Học sinh</th>
                          <th className="py-1.5 px-2.5 text-left">Máy</th>
                          <th className="py-1.5 px-2.5 text-left">Ca</th>
                          <th className="py-1.5 px-2.5 text-left">Trạng thái (bấm để đổi)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {attRecords.map((r, i) => (
                          <tr key={r.studentId}>
                            <td className="py-1.5 px-2.5 font-semibold">{r.studentName}</td>
                            <td className="py-1.5 px-2.5 font-mono text-blue-600">{r.machineName}</td>
                            <td className="py-1.5 px-2.5">{r.shift}</td>
                            <td className="py-1.5 px-2.5">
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
                                        prev.map((x, idx) =>
                                          idx === i ? { ...x, status: opt.s } : x
                                        )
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
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Lab Usage Log History */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-xs text-slate-700 dark:text-slate-200">
                    Sổ nhật ký sử dụng phòng máy ({store.logs.length} buổi)
                  </h4>
                  <div className="flex items-center gap-2">
                    <select
                      value={logFilterTeacher}
                      onChange={(e) => setLogFilterTeacher(e.target.value)}
                      className="px-2.5 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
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
                      onClick={handleExportLogsCsv}
                      disabled={store.logs.length === 0}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Xuất Sổ phòng máy (Excel CSV)
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {store.logs.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      Chưa có nhật ký buổi thực hành nào. Bấm "Lưu vào Sổ phòng máy" sau mỗi tiết dạy để lưu hồ sơ.
                    </p>
                  ) : (
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                        <tr>
                          <th className="py-2 px-2.5 text-left">Ngày / Giờ</th>
                          <th className="py-2 px-2.5 text-left">Giáo viên</th>
                          <th className="py-2 px-2.5 text-left">Lớp & Ca</th>
                          <th className="py-2 px-2.5 text-left">Tiết / Bài học</th>
                          <th className="py-2 px-2.5 text-center">Có mặt</th>
                          <th className="py-2 px-2.5 text-left">Tình trạng máy</th>
                          <th className="py-2 px-2 text-center w-8"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {store.logs
                          .filter((l) => logFilterTeacher === "all" || l.teacherName === logFilterTeacher)
                          .map((l) => (
                            <tr key={l.id}>
                              <td className="py-2 px-2.5 font-mono text-[11px]">
                                {l.date} {l.time}
                              </td>
                              <td className="py-2 px-2.5 font-semibold">{l.teacherName}</td>
                              <td className="py-2 px-2.5">
                                <span className="font-bold text-pink-600">{l.className}</span>{" "}
                                <span className="text-slate-400">({l.shift})</span>
                              </td>
                              <td className="py-2 px-2.5">
                                <strong>{l.period}</strong> — {l.lessonTitle}
                              </td>
                              <td className="py-2 px-2.5 text-center">
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-bold">
                                  {l.presentCount}/{l.totalStudents}
                                </span>
                              </td>
                              <td className="py-2 px-2.5 text-slate-500">{l.deviceNote}</td>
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
            </div>
          )}

          {/* TAB 3: MULTIPLE TEACHERS SHARING THE LAB */}
          {tab === "teachers" && (
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-3">
                <h4 className="font-bold text-xs text-blue-800 dark:text-blue-300">
                  Thêm giáo viên cùng sử dụng phòng máy này
                </h4>
                <div className="grid sm:grid-cols-4 gap-2">
                  <input
                    value={newTeacherName}
                    onChange={(e) => setNewTeacherName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddTeacher()}
                    placeholder="Họ tên giáo viên (VD: Cô Nguyễn Thị Hoa)"
                    className="sm:col-span-2 px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    value={newTeacherSubject}
                    onChange={(e) => setNewTeacherSubject(e.target.value)}
                    placeholder="Bộ môn (Tin học...)"
                    className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={handleAddTeacher}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <UserPlus className="w-4 h-4" /> Thêm giáo viên
                  </button>
                </div>
                <input
                  value={newTeacherNote}
                  onChange={(e) => setNewTeacherNote(e.target.value)}
                  placeholder="Ghi chú / SĐT / Tổ chuyên môn (không bắt buộc)..."
                  className="w-full px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {store.teachers.map((t) => {
                  const isCurrent = store.activeTeacherId === t.id;
                  const classCount = store.classes.filter((c) => c.teacherId === t.id).length;
                  const logCount = store.logs.filter((l) => l.teacherName === t.name).length;
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        onChangeStore({ ...store, activeTeacherId: t.id });
                        onNotify(`Đã chuyển Giáo viên trực phòng máy: ${t.name}`);
                      }}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-2 ${
                        isCurrent
                          ? "border-blue-500 bg-blue-50/70 dark:bg-blue-950/30 ring-2 ring-blue-500/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm flex items-center gap-1.5">
                            {t.name}
                            {isCurrent && (
                              <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px]">
                                Đang trực
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">{t.subject}</div>
                        </div>
                        {store.teachers.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!window.confirm(`Xóa giáo viên "${t.name}"?`)) return;
                              const nextTeachers = store.teachers.filter((x) => x.id !== t.id);
                              const fallbackId = nextTeachers[0].id;
                              onChangeStore({
                                ...store,
                                teachers: nextTeachers,
                                activeTeacherId:
                                  store.activeTeacherId === t.id ? fallbackId : store.activeTeacherId,
                                classes: store.classes.map((c) =>
                                  c.teacherId === t.id ? { ...c, teacherId: fallbackId } : c
                                ),
                              });
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {t.note && <div className="text-[11px] text-slate-500">{t.note}</div>}
                      <div className="flex items-center gap-2 text-[11px] pt-1">
                        <span className="px-2 py-0.5 rounded-lg bg-pink-500/10 text-pink-700 dark:text-pink-400 font-semibold">
                          {classCount} lớp phụ trách
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold">
                          {logCount} tiết đã dạy
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: BACKUP & RESTORE */}
          {tab === "backup" && (
            <div className="flex-1 p-6 max-w-2xl mx-auto flex flex-col justify-center gap-4">
              <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-sm">Sao lưu & Khôi phục toàn bộ dữ liệu phòng máy</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Xuất toàn bộ danh sách giáo viên ({store.teachers.length}), các lớp học ({store.classes.length}),
                  phân công chỗ ngồi, chia ca/nhóm và sổ sử dụng phòng máy ({store.logs.length} buổi) thành 1 tệp{" "}
                  <code>.json</code> để dự phòng hoặc chuyển sang máy giáo viên khác.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleExportBackupJson}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" /> Xuất tệp sao lưu (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => jsonInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Upload className="w-4 h-4" /> Nhập từ tệp sao lưu (.json)
                  </button>
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleImportBackupJson}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
