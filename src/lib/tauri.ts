// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Tauri v2 IPC Wrapper with safe browser fallback

import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";
import type { StudentInfo, SystemInfo } from "../types";

export interface AppConfig {
  setup_done: boolean;
  role: "teacher" | "student";
  teacher_name: string;
  port: number;
  passphrase: string;
  admin_password: string;
  machine_name: string;
  student_name: string;
  teacher_ip: string;
  ai_api_key: string;
  ai_model: string;
  broadcast_fps: number;
  broadcast_width: number;
}

export interface DocParagraph {
  text: string;
  bold?: boolean;
  center?: boolean;
  heading?: boolean;
}

export interface SlideData {
  title: string;
  bullets: string[];
}

export const isTauriRuntime = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export async function getSystemInfo(): Promise<SystemInfo> {
  if (!isTauriRuntime()) {
    return {
      app_name: "Lớp Học Tin",
      version: "1.0.0",
      author: "thanhpv",
      local_ip: "192.168.1.10",
      hostname: "GV-PHONGMAY-01",
      default_port: 5600,
      server_running: true,
      broadcasting: false,
    };
  }
  return invoke<SystemInfo>("get_system_info");
}

export async function startTeacherServer(
  port: number,
  passphrase: string,
  adminPassword: string,
  teacherName: string
): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("start_teacher_server", {
    port,
    passphrase,
    adminPassword,
    teacherName,
  });
}

export async function hideToTray(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("hide_to_tray");
}

export async function showFromTray(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("show_from_tray");
}

export async function stopTeacherServer(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("stop_teacher_server");
}

export async function getStudents(): Promise<StudentInfo[]> {
  if (!isTauriRuntime()) return [];
  return invoke<StudentInfo[]>("get_students");
}

export async function sendClassroomCommand(
  ids: string[],
  cmd: string,
  payload: Record<string, unknown> = {}
): Promise<number> {
  if (!isTauriRuntime()) return ids.length;
  return invoke<number>("send_classroom_command", { ids, cmd, payload });
}

export async function toggleBroadcast(
  ids: string[],
  enable: boolean,
  fps = 15,
  width = 1280
): Promise<boolean> {
  if (!isTauriRuntime()) return enable;
  return invoke<boolean>("toggle_broadcast", { ids, enable, fps, width });
}

export async function pickAndDistributeFile(ids: string[]): Promise<{ sent: number; path: string } | null> {
  if (!isTauriRuntime()) {
    return { sent: ids.length, path: "BaiTap_ThucHanh.docx" };
  }
  const selected = await openDialog({
    multiple: false,
    title: "Chọn tệp để gửi tới học sinh",
  });
  if (!selected || Array.isArray(selected)) return null;
  const sent = await invoke<number>("distribute_file", { ids, filePath: selected });
  return { sent, path: selected };
}

export async function createStudentFolders(ids: string[]): Promise<number> {
  if (!isTauriRuntime()) return ids.length;
  return invoke<number>("create_student_folders", { ids });
}

export async function collectWork(
  ids: string[],
  folderName: string,
  classLabel?: string
): Promise<number> {
  if (!isTauriRuntime()) return ids.length;
  return invoke<number>("collect_work", {
    ids,
    folderName,
    classLabel: classLabel || null,
  });
}

export async function openTeacherCollectFolder(): Promise<string> {
  if (!isTauriRuntime()) return "Desktop\\Bài tập HS làm";
  return invoke<string>("open_teacher_collect_folder");
}

export async function openStudentFolder(folderName: string): Promise<string> {
  if (!isTauriRuntime()) return `Desktop\\${folderName}`;
  return invoke<string>("open_student_folder", { folderName });
}

export async function studentSubmitWork(folderName = "Bài tập HS làm"): Promise<number> {
  if (!isTauriRuntime()) return 1;
  return invoke<number>("student_submit_work", { folderName });
}

export async function openExternalUrl(target: string): Promise<void> {
  if (!isTauriRuntime()) {
    window.open(target, "_blank");
    return;
  }
  await invoke("open_external_url", { target });
}

export async function saveAppData(name: string, data: unknown): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke("save_app_data", { name, content: JSON.stringify(data) });
  } catch {
    // ignore background persistence failure
  }
}

export async function loadAppData<T>(name: string): Promise<T | null> {
  if (!isTauriRuntime()) return null;
  try {
    const raw = await invoke<string | null>("load_app_data", { name });
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function toggleStudentShowcase(sourceId: string | null): Promise<boolean> {
  if (!isTauriRuntime()) return Boolean(sourceId);
  return invoke<boolean>("toggle_student_showcase", { sourceId });
}

export async function saveStudentSnapshot(
  classLabel: string,
  machineName: string,
  b64Jpeg: string
): Promise<string> {
  if (!isTauriRuntime()) return `Desktop\\MinhChung_LopHocTin\\${machineName}.jpg`;
  return invoke<string>("save_student_snapshot", { classLabel, machineName, b64Jpeg });
}

export async function startStudentAgent(params: {
  teacherIp: string;
  port: number;
  passphrase: string;
  machineName: string;
  studentName: string;
}): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("start_student_agent", params);
}

export async function stopStudentAgent(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("stop_student_agent");
}

export async function studentRaiseHand(on: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("student_raise_hand", { on });
}

export async function studentSendEvent(
  cmd: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("student_send_event", { cmd, payload });
}

export async function aiGenerate(
  apiKey: string,
  model: string,
  prompt: string
): Promise<string> {
  if (!isTauriRuntime()) {
    throw new Error("Tính năng gọi Gemini AI chỉ hoạt động trên bản cài đặt Desktop.");
  }
  return invoke<string>("ai_generate", { apiKey, model, prompt });
}

export interface GeminiModelInfo {
  id: string;
  display_name: string;
}

export async function aiListModels(apiKey: string): Promise<GeminiModelInfo[]> {
  if (!isTauriRuntime()) return [];
  return invoke<GeminiModelInfo[]>("ai_list_models", { apiKey });
}

export async function exportWordDocx(
  folder: string,
  filename: string,
  title: string,
  paragraphs: DocParagraph[]
): Promise<string> {
  if (!isTauriRuntime()) return `Desktop\\${folder}\\${filename}.docx`;
  return invoke<string>("export_word_docx", { folder, filename, title, paragraphs });
}

export async function exportPowerpointPptx(
  folder: string,
  filename: string,
  title: string,
  slides: SlideData[]
): Promise<string> {
  if (!isTauriRuntime()) return `Desktop\\${folder}\\${filename}.pptx`;
  return invoke<string>("export_powerpoint_pptx", { folder, filename, title, slides });
}

export interface LicenseStatus {
  machine_code: string;
  state: "active" | "trial" | "expired";
  days_left: number | null;
  kind: string;
  licensee: string;
  expiry: string | null;
  message: string;
}

export async function getLicenseStatus(): Promise<LicenseStatus> {
  if (!isTauriRuntime()) {
    return {
      machine_code: "LHT-DEMO-2026-8888",
      state: "trial",
      days_left: 7,
      kind: "Dùng thử 7 ngày",
      licensee: "Chưa kích hoạt",
      expiry: null,
      message:
        "Đang dùng thử: còn 7 ngày. Liên hệ Zalo 0962999920 (Phạm Văn Thành) để nhận mã kích hoạt miễn phí.",
    };
  }
  return invoke<LicenseStatus>("get_license_status");
}

export async function activateLicense(key: string): Promise<LicenseStatus> {
  if (!isTauriRuntime()) {
    throw new Error("Chỉ kích hoạt được trên bản cài đặt Desktop (.msi/.exe).");
  }
  return invoke<LicenseStatus>("activate_license", { key });
}

export async function syncLicenseToStudents(ids: string[]): Promise<number> {
  if (!isTauriRuntime()) return ids.length;
  return invoke<number>("sync_license_to_students", { ids });
}

export async function loadAppConfig(): Promise<AppConfig> {
  if (!isTauriRuntime()) {
    return {
      setup_done: true,
      role: "teacher",
      teacher_name: "Phòng Tin Học 01",
      port: 5600,
      passphrase: "LopHocTin@2026",
      admin_password: "LopHocTin@2026",
      machine_name: "MAY-01",
      student_name: "",
      teacher_ip: "",
      ai_api_key: "",
      ai_model: "gemini-2.5-flash",
      broadcast_fps: 15,
      broadcast_width: 1280,
    };
  }
  return invoke<AppConfig>("load_config");
}

export interface KnownMachine {
  machine_name: string;
  student_name: string;
  ip: string;
  mac_address: string;
  last_seen: string;
}

export async function listKnownMachines(): Promise<KnownMachine[]> {
  if (!isTauriRuntime()) return [];
  return invoke<KnownMachine[]>("list_known_machines");
}

export async function saveKnownMachine(params: {
  machineName: string;
  macAddress: string;
  studentName: string;
  ip?: string;
}): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("save_known_machine", params);
}

export async function deleteKnownMachine(machineName: string): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("delete_known_machine", { machineName });
}

export async function wakeMachines(macs: string[]): Promise<number> {
  if (!isTauriRuntime()) return macs.length;
  return invoke<number>("wake_machines", { macs });
}

export async function openLanFirewall(port: number): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("open_lan_firewall", { port });
}

export async function setStudentAutostart(enable: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("set_student_autostart", { enable });
}

export async function saveAppConfig(cfg: AppConfig): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("save_config", { cfg });
}

export async function checkAndInstallOnlineUpdate(
  onProgress?: (msg: string) => void
): Promise<{ updated: boolean; version?: string; message: string }> {
  if (!isTauriRuntime()) {
    return {
      updated: false,
      message: "Chế độ xem thử trình duyệt — chạy bản Desktop để kiểm tra cập nhật GitHub.",
    };
  }
  onProgress?.("Đang kết nối GitHub Releases...");
  const update = await check();
  if (!update) {
    return { updated: false, message: "Bạn đang dùng phiên bản mới nhất của Lớp Học Tin!" };
  }
  onProgress?.(`Tìm thấy phiên bản ${update.version}. Đang tải và xác thực chữ ký...`);
  await update.downloadAndInstall();
  onProgress?.("Cài đặt hoàn tất, đang khởi động lại...");
  await relaunch();
  return { updated: true, version: update.version, message: `Đã cập nhật lên v${update.version}` };
}

export async function pickAndInstallLocalUpdate(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  const selected = await openDialog({
    multiple: false,
    title: "Chọn bộ cài Lớp Học Tin (.msi hoặc .exe)",
    filters: [{ name: "Bộ cài Windows", extensions: ["msi", "exe"] }],
  });
  if (!selected || Array.isArray(selected)) return false;
  await invoke("install_local_update", { installerPath: selected });
  return true;
}

export async function pickAndPushLanUpdate(ids: string[]): Promise<{ sent: number; path: string } | null> {
  if (!isTauriRuntime()) {
    return { sent: ids.length, path: "LopHocTin_1.1.0_x64.msi" };
  }
  const selected = await openDialog({
    multiple: false,
    title: "Chọn bộ cài (.msi / .exe) để đẩy xuống máy học sinh qua LAN",
    filters: [{ name: "Bộ cài Windows", extensions: ["msi", "exe"] }],
  });
  if (!selected || Array.isArray(selected)) return null;
  const sent = await invoke<number>("push_lan_update", { ids, installerPath: selected });
  return { sent, path: selected };
}

export async function listenEvent<T>(
  event: string,
  handler: (payload: T) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) return () => {};
  return listen<T>(event, (e) => handler(e.payload));
}
