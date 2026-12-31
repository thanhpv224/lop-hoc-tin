// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Wake-on-LAN (Khởi động máy qua mạng LAN)

import React, { useEffect, useState } from "react";
import { CheckSquare, Plus, Square, Trash2, X, Zap } from "lucide-react";
import {
  deleteKnownMachine,
  listKnownMachines,
  saveKnownMachine,
  wakeMachines,
  type KnownMachine,
} from "../lib/tauri";
import type { StudentInfo } from "../types";

interface WakeOnLanModalProps {
  onlineStudents: StudentInfo[];
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export const WakeOnLanModal: React.FC<WakeOnLanModalProps> = ({
  onlineStudents,
  onNotify,
  onClose,
}) => {
  const [machines, setMachines] = useState<KnownMachine[]>([]);
  const [selectedMacs, setSelectedMacs] = useState<string[]>([]);
  const [newName, setNewName] = useState("");
  const [newMac, setNewMac] = useState("");
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    const list = await listKnownMachines();
    setMachines(list);
  };

  useEffect(() => {
    void reload();
  }, []);

  const onlineNames = new Set(onlineStudents.filter((s) => s.online).map((s) => s.machine_name));
  const offlineMacs = machines
    .filter((m) => !onlineNames.has(m.machine_name))
    .map((m) => m.mac_address);

  const toggleMac = (mac: string) => {
    setSelectedMacs((prev) =>
      prev.includes(mac) ? prev.filter((x) => x !== mac) : [...prev, mac]
    );
  };

  const handleWake = async (macs: string[], label: string) => {
    if (macs.length === 0) {
      onNotify("Không có máy nào có địa chỉ MAC để gửi tín hiệu bật máy!");
      return;
    }
    const count = await wakeMachines(macs);
    onNotify(`⚡ Đã gửi gói tín hiệu Wake-on-LAN tới ${count} máy (${label})!`);
  };

  const handleAddManual = async () => {
    if (!newName.trim() || !newMac.trim()) {
      setError("Vui lòng nhập Tên máy và Địa chỉ MAC (VD: AA:BB:CC:DD:EE:FF)");
      return;
    }
    setError(null);
    try {
      await saveKnownMachine({
        machineName: newName.trim(),
        macAddress: newMac.trim(),
        studentName: "",
      });
      setNewName("");
      setNewMac("");
      await reload();
      onNotify("Đã lưu địa chỉ MAC vào danh sách bật máy LAN!");
    } catch (err) {
      setError(String(err));
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[84vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-600 to-rose-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Zap className="w-5 h-5" />
            <div>
              <h2 className="font-bold text-base">Khởi động máy qua mạng LAN (Wake-on-LAN)</h2>
              <p className="text-xs text-amber-100">
                Tự động ghi nhớ địa chỉ MAC khi máy học sinh kết nối • Bật từng máy hoặc cả phòng máy 1 chạm
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleWake(offlineMacs, "tất cả máy đang tắt")}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <Zap className="w-4 h-4" /> Bật tất cả máy đang tắt ({offlineMacs.length})
              </button>
              <button
                type="button"
                disabled={selectedMacs.length === 0}
                onClick={() => void handleWake(selectedMacs, "các máy đã chọn")}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Zap className="w-4 h-4" /> Bật {selectedMacs.length} máy đã chọn
              </button>
            </div>
            <span className="text-xs text-slate-500">
              Đã ghi nhớ: <strong>{machines.length}</strong> máy
            </span>
          </div>

          {/* Add manual MAC form */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Thêm thủ công địa chỉ MAC (nếu máy chưa từng kết nối vào phần mềm)
            </div>
            <div className="grid sm:grid-cols-12 gap-2">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Tên máy (VD: MAY-01)"
                className="sm:col-span-4 px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
              <input
                value={newMac}
                onChange={(e) => setNewMac(e.target.value)}
                placeholder="Địa chỉ MAC (VD: AA:BB:CC:DD:EE:FF)"
                className="sm:col-span-5 px-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={() => void handleAddManual()}
                className="sm:col-span-3 px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm máy
              </button>
            </div>
            {error && <div className="text-xs text-rose-600 font-medium">❌ {error}</div>}
          </div>

          {/* Machines Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {machines.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Chưa có máy nào được ghi nhớ MAC. Khi máy học sinh kết nối 1 lần, phần mềm sẽ tự động lưu địa chỉ MAC tại đây!
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {machines.map((m) => {
                  const isOn = onlineNames.has(m.machine_name);
                  const checked = selectedMacs.includes(m.mac_address);
                  return (
                    <div
                      key={m.machine_name}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <button
                        type="button"
                        onClick={() => toggleMac(m.mac_address)}
                        className="flex items-center gap-3 text-left flex-1 min-w-0"
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        )}
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isOn ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="font-bold truncate">
                            {m.machine_name}{" "}
                            <span className="font-normal text-slate-400">
                              {isOn ? "(Đang bật)" : "(Đang tắt)"}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            MAC: {m.mac_address} {m.ip ? `• IP: ${m.ip}` : ""}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleWake([m.mac_address], m.machine_name)}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold flex items-center gap-1 hover:bg-amber-100"
                        >
                          <Zap className="w-3.5 h-3.5" /> Bật
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteKnownMachine(m.machine_name);
                            await reload();
                          }}
                          title="Xóa khỏi danh sách"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/50 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>Lưu ý kỹ thuật:</strong> Để máy học sinh nhận lệnh bật từ xa qua dây mạng LAN, máy học sinh cần được bật tùy chọn{" "}
            <code className="font-mono">Wake on LAN / Power On By PCI-E</code> trong BIOS và bật{" "}
            <code className="font-mono">Wake on Magic Packet</code> trong cài đặt card mạng Windows.
          </div>
        </div>
      </div>
    </div>
  );
};
