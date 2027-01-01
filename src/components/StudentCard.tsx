// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Student Monitor Card

import React from "react";
import {
  Check,
  Hand,
  Keyboard,
  KeyboardOff,
  Lock,
  MessageSquare,
  Monitor,
  Maximize2,
  VolumeX,
  WifiOff,
  Cast,
} from "lucide-react";
import type { StudentInfo } from "../types";

interface StudentCardProps {
  student: StudentInfo;
  selected: boolean;
  onToggleSelect: (id: string) => void;
  onZoom: (student: StudentInfo) => void;
  onMessage: (student: StudentInfo) => void;
  onInputLock: (student: StudentInfo, locked: boolean) => void;
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  selected,
  onToggleSelect,
  onZoom,
  onMessage,
  onInputLock,
}) => {
  return (
    <div
      onClick={() => onToggleSelect(student.id)}
      onDoubleClick={() => onZoom(student)}
      className={`group relative flex flex-col rounded-2xl border transition-all duration-150 cursor-pointer overflow-hidden bg-white dark:bg-slate-900 ${
        selected
          ? "border-blue-500 ring-2 ring-blue-500/25 shadow-md shadow-blue-500/10"
          : "border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm"
      }`}
    >
      {/* Screen Preview Area */}
      <div className="relative aspect-[16/10] w-full bg-slate-900 overflow-hidden flex items-center justify-center">
        {student.thumbnail_b64 ? (
          <img
            src={`data:image/jpeg;base64,${student.thumbnail_b64}`}
            alt={student.machine_name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 text-slate-500">
            <Monitor className="w-8 h-8 opacity-40" />
            <span className="text-[11px] font-medium opacity-70">
              {student.online ? "Đang chờ khung hình..." : "Ngoại tuyến"}
            </span>
          </div>
        )}

        {/* Lock Overlay */}
        {student.locked && (
          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center text-white gap-1">
            <Lock className="w-6 h-6 text-amber-400" />
            <span className="text-[11px] font-semibold tracking-wide">ĐANG KHÓA</span>
          </div>
        )}

        {/* Top-left selection checkbox */}
        <div
          className={`absolute top-2 left-2 w-5 h-5 rounded-md flex items-center justify-center transition-all ${
            selected
              ? "bg-blue-600 text-white shadow"
              : "bg-black/40 text-transparent border border-white/40 group-hover:bg-black/60"
          }`}
        >
          <Check className="w-3.5 h-3.5 stroke-[3]" />
        </div>

        {/* Top-right status pills */}
        <div className="absolute top-2 right-2 flex items-center gap-1">
          {student.hand_raised && (
            <span
              title="Học sinh đang giơ tay"
              className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold shadow animate-pulse"
            >
              <Hand className="w-3 h-3" /> Giơ tay
            </span>
          )}
          {student.input_locked && (
            <span
              title="Đang khóa chuột & bàn phím"
              className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold shadow"
            >
              <KeyboardOff className="w-3 h-3" />
            </span>
          )}
          {student.broadcasting && (
            <span
              title="Đang nhận trình chiếu"
              className="p-1 rounded-full bg-cyan-500 text-white shadow"
            >
              <Cast className="w-3 h-3" />
            </span>
          )}
          {student.internet_blocked && (
            <span
              title="Đã chặn Internet"
              className="p-1 rounded-full bg-rose-500 text-white shadow"
            >
              <WifiOff className="w-3 h-3" />
            </span>
          )}
          {student.muted && (
            <span
              title="Đã tắt loa"
              className="p-1 rounded-full bg-slate-700 text-white shadow"
            >
              <VolumeX className="w-3 h-3" />
            </span>
          )}
        </div>

        {/* Active App Pill (bottom-left of screen preview) */}
        {student.online && student.active_app && (
          <div
            title={`Ứng dụng đang mở: ${student.active_app}`}
            className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/75 text-cyan-200 text-[10px] font-semibold backdrop-blur-sm max-w-[68%] truncate"
          >
            {student.active_app}
          </div>
        )}

        {/* Quick zoom button on hover */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onZoom(student);
          }}
          title="Phóng to màn hình"
          className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/75 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-600"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Footer Info + 3 Quick Action Icon Buttons */}
      <div className="px-3 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${
                student.online ? "bg-emerald-500" : "bg-slate-400"
              }`}
            />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
              {student.machine_name}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate pl-3.5">
            {student.student_name || student.ip}
          </div>
        </div>

        {/* 3 Icon-Only Quick Action Buttons: Message, Lock Input, Unlock Input */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            disabled={!student.online}
            onClick={(e) => {
              e.stopPropagation();
              onMessage(student);
            }}
            title="Nhắn tin riêng máy này"
            className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200/70 dark:border-purple-800/60 disabled:opacity-35 transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!student.online}
            onClick={(e) => {
              e.stopPropagation();
              onInputLock(student, true);
            }}
            title="Khóa chuột & bàn phím máy này"
            className={`p-1.5 rounded-lg border disabled:opacity-35 transition-colors ${
              student.input_locked
                ? "bg-orange-500 text-white border-orange-500 shadow-sm"
                : "bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/60 border-orange-200/70 dark:border-orange-800/60"
            }`}
          >
            <KeyboardOff className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!student.online}
            onClick={(e) => {
              e.stopPropagation();
              onInputLock(student, false);
            }}
            title="Mở chuột & bàn phím máy này"
            className="p-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200/70 dark:border-teal-800/60 disabled:opacity-35 transition-colors"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">
          {student.ip.split(".").pop()}
        </span>
      </div>
    </div>
  );
};
