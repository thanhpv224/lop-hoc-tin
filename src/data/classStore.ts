// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Persistent Multi-Teacher, Class, Shift/Group & Lab Usage Log Store

export interface LabTeacher {
  id: string;
  name: string;
  subject: string;
  note: string;
}

export interface ClassStudent {
  id: string;
  stt: number;
  name: string;
  machineName: string;
  shift: string; // "Cả lớp" | "Ca 1" | "Ca 2" | "Nhóm 1" | "Nhóm 2" ...
  note: string;
}

export interface LabClass {
  id: string;
  name: string;
  grade: string;
  teacherId: string;
  shifts: string[];
  students: ClassStudent[];
  note: string;
}

export type AttendanceStatus = "present" | "excused" | "unexcused";

export interface AttendanceRecord {
  studentId: string;
  studentName: string;
  machineName: string;
  shift: string;
  status: AttendanceStatus;
  note: string;
}

export interface LabUsageLog {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  teacherName: string;
  className: string;
  shift: string;
  period: string;
  lessonTitle: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  deviceNote: string;
  records: AttendanceRecord[];
}

export interface GradeEntry {
  id: string;
  date: string;
  className: string;
  machineName: string;
  studentName: string;
  kind: "exam" | "star" | "work";
  value: number; // exam score (0-10), stars count, or file count
  label: string;
}

export interface MaintenanceTicket {
  id: string;
  date: string;
  time: string;
  machineName: string;
  studentName: string;
  category: string;
  detail: string;
  status: "pending" | "resolved";
}

export interface LabClassStore {
  teachers: LabTeacher[];
  activeTeacherId: string;
  classes: LabClass[];
  activeClassId: string;
  activeShift: string;
  logs: LabUsageLog[];
  gradeEntries?: GradeEntry[];
  maintenanceTickets?: MaintenanceTicket[];
}

const STORAGE_KEY = "lht_lab_classes_v2";

export const DEFAULT_SHIFTS = ["Cả lớp", "Ca 1", "Ca 2", "Nhóm 1", "Nhóm 2", "Nhóm 3"];

export function normalizeMachineKey(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[\s_-]+/g, "");
}

export function createDefaultLabStore(): LabClassStore {
  const defaultTeacherId = "gv_default_1";
  return {
    teachers: [
      {
        id: defaultTeacherId,
        name: "Phạm Văn Thành",
        subject: "Tin học",
        note: "Giáo viên phụ trách phòng máy",
      },
    ],
    activeTeacherId: defaultTeacherId,
    classes: [
      {
        id: "cls_6a1",
        name: "6A1",
        grade: "Khối 6",
        teacherId: defaultTeacherId,
        shifts: ["Cả lớp", "Ca 1", "Ca 2"],
        students: [],
        note: "",
      },
      {
        id: "cls_6a2",
        name: "6A2",
        grade: "Khối 6",
        teacherId: defaultTeacherId,
        shifts: ["Cả lớp", "Ca 1", "Ca 2"],
        students: [],
        note: "",
      },
      {
        id: "cls_7a1",
        name: "7A1",
        grade: "Khối 7",
        teacherId: defaultTeacherId,
        shifts: ["Cả lớp", "Ca 1", "Ca 2"],
        students: [],
        note: "",
      },
      {
        id: "cls_10a1",
        name: "10A1",
        grade: "Khối 10",
        teacherId: defaultTeacherId,
        shifts: ["Cả lớp", "Ca 1", "Ca 2"],
        students: [],
        note: "",
      },
    ],
    activeClassId: "cls_6a1",
    activeShift: "Cả lớp",
    logs: [],
    gradeEntries: [],
    maintenanceTickets: [],
  };
}

export function loadLabClassStore(): LabClassStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LabClassStore>;
      if (
        Array.isArray(parsed.teachers) &&
        parsed.teachers.length > 0 &&
        Array.isArray(parsed.classes) &&
        parsed.classes.length > 0
      ) {
        return {
          teachers: parsed.teachers,
          activeTeacherId: parsed.activeTeacherId || parsed.teachers[0].id,
          classes: parsed.classes,
          activeClassId: parsed.activeClassId || parsed.classes[0].id,
          activeShift: parsed.activeShift || "Cả lớp",
          logs: Array.isArray(parsed.logs) ? parsed.logs : [],
          gradeEntries: Array.isArray(parsed.gradeEntries) ? parsed.gradeEntries : [],
          maintenanceTickets: Array.isArray(parsed.maintenanceTickets)
            ? parsed.maintenanceTickets
            : [],
        };
      }
    }
  } catch {
    // ignore corrupted localStorage
  }
  return createDefaultLabStore();
}

export function saveLabClassStore(store: LabClassStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Parses pasted text from Excel / SMAS / VnEdu or CSV lines into ClassStudent items.
 * Supports:
 * - Single column: "Nguyễn Văn An"
 * - Numbered: "1\tNguyễn Văn An" or "1. Nguyễn Văn An"
 * - Multi-column (Tab or comma): "STT\tHọ tên\tMáy\tCa"
 */
export function parseStudentLines(
  rawText: string,
  startingStt: number,
  defaultShift = "Cả lớp"
): ClassStudent[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const result: ClassStudent[] = [];
  let stt = startingStt;

  for (const line of lines) {
    // Skip common header rows
    const lower = line.toLowerCase();
    if (
      (lower.includes("họ") && lower.includes("tên")) ||
      lower.startsWith("stt,") ||
      lower.startsWith("stt\t")
    ) {
      continue;
    }

    const parts = line.includes("\t")
      ? line.split("\t").map((p) => p.trim())
      : line.includes(",")
      ? line.split(",").map((p) => p.trim().replace(/^"|"$/g, ""))
      : [line];

    let name = "";
    let machineName = "";
    let shift = defaultShift;

    if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
      // Format: STT | Name | [Machine] | [Shift]
      name = parts[1] || "";
      machineName = parts[2] || "";
      if (parts[3]) shift = parts[3];
    } else if (parts.length >= 2) {
      // Format: Name | Machine | [Shift]
      name = parts[0] || "";
      machineName = parts[1] || "";
      if (parts[2]) shift = parts[2];
    } else {
      // Single column: strip optional leading "1. " or "01) "
      name = parts[0].replace(/^\d+\s*[.):\-]\s*/, "").trim();
    }

    if (!name) continue;
    result.push({
      id: `hs_${Date.now()}_${stt}_${Math.random().toString(36).slice(2, 6)}`,
      stt,
      name,
      machineName,
      shift,
      note: "",
    });
    stt += 1;
  }

  return result;
}

/**
 * Formats a machine label with zero-padded 2 digits (e.g. MAY-01, MAY-02...).
 */
export function formatMachineName(prefix: string, index1Based: number): string {
  const num = index1Based < 10 ? `0${index1Based}` : `${index1Based}`;
  return `${prefix}${num}`;
}

/**
 * Triggers a UTF-8 BOM CSV download that opens cleanly with Vietnamese fonts in Excel.
 */
export function downloadCsvUtf8(filename: string, headers: string[], rows: string[][]): void {
  const escapeCell = (val: string) => {
    const s = String(val ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvLines = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ];
  const bom = "\uFEFF";
  const blob = new Blob([bom + csvLines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
