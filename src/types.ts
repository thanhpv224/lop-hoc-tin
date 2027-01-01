// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System

export interface StudentInfo {
  id: string;
  machine_name: string;
  student_name: string;
  ip: string;
  online: boolean;
  locked: boolean;
  input_locked: boolean;
  internet_blocked: boolean;
  muted: boolean;
  hand_raised: boolean;
  broadcasting: boolean;
  active_app?: string;
  thumbnail_b64: string | null;
  last_seen: string;
}

export interface SystemInfo {
  app_name: string;
  version: string;
  author: string;
  local_ip: string;
  hostname: string;
  default_port: number;
  server_running: boolean;
  broadcasting: boolean;
}

export interface CollectedWorkItem {
  machine_name: string;
  files: number;
  dest: string;
  time: string;
}

export type NavTab = "monitor" | "broadcast" | "files" | "settings";
export type CardSize = "sm" | "md" | "lg";
export type AppRole = "teacher" | "student";
