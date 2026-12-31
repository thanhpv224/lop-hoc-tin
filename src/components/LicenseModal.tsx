// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — License Activation & 7-Day Trial Modal

import React, { useState } from "react";
import { Check, Copy, KeyRound, ShieldCheck, ShieldAlert, X } from "lucide-react";
import { activateLicense, type LicenseStatus } from "../lib/tauri";

interface LicenseModalProps {
  license: LicenseStatus;
  blocking?: boolean;
  onActivated: (next: LicenseStatus) => void;
  onClose?: () => void;
}

export const LicenseModal: React.FC<LicenseModalProps> = ({
  license,
  blocking = false,
  onActivated,
  onClose,
}) => {
  const [keyInput, setKeyInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCopyMachineCode = async () => {
    try {
      await navigator.clipboard.writeText(license.machine_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleActivate = async () => {
    if (!keyInput.trim()) {
      setError("Vui lòng dán mã kích hoạt (bắt đầu bằng LHTKEY.)");
      return;
    }
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const next = await activateLicense(keyInput.trim());
      setSuccess("Kích hoạt bản quyền thành công! Toàn bộ tính năng đã được mở khóa.");
      onActivated(next);
      setKeyInput("");
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const isActive = license.state === "active";
  const isExpired = license.state === "expired";

  return (
    <div
      onClick={() => {
        if (!blocking && onClose) onClose();
      }}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div
          className={`px-6 py-4 text-white flex items-center justify-between ${
            isActive
              ? "bg-gradient-to-r from-emerald-600 to-teal-600"
              : isExpired
              ? "bg-gradient-to-r from-rose-600 to-amber-600"
              : "bg-gradient-to-r from-blue-700 to-cyan-600"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
              {isActive ? (
                <ShieldCheck className="w-5 h-5" />
              ) : isExpired ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <KeyRound className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-base">Bản quyền Lớp Học Tin</h3>
              <p className="text-xs text-white/90">
                {license.kind}
                {license.days_left !== null ? ` • Còn ${license.days_left} ngày` : ""}
              </p>
            </div>
          </div>

          {!blocking && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-white/15"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {license.message}
          </div>

          {/* Machine Code Box */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
              Mã máy cài đặt (gửi mã này cho tác giả để nhận khóa mở miễn phí)
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono text-sm font-bold tracking-wider text-blue-700 dark:text-blue-400 select-all border border-slate-200 dark:border-slate-700">
                {license.machine_code}
              </div>
              <button
                type="button"
                onClick={handleCopyMachineCode}
                className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Đã chép" : "Sao chép"}
              </button>
            </div>
          </div>

          {/* Key Activation Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
              Nhập Mã kích hoạt (do tác giả Phạm Văn Thành cấp)
            </label>
            <textarea
              rows={3}
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value);
                setError(null);
              }}
              placeholder="Dán mã kích hoạt bắt đầu bằng LHTKEY. vào đây..."
              className="w-full p-3 rounded-xl font-mono text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
              ❌ {error}
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
              ✅ {success}
            </div>
          )}

          <div className="flex items-center justify-between pt-1 gap-3">
            <div className="text-[11px] text-slate-500 leading-snug">
              <div>
                Tác giả: <strong>Phạm Văn Thành</strong> (thanhpv)
              </div>
              <div>
                Zalo cấp mã miễn phí: <strong className="text-blue-600 dark:text-blue-400">0962999920</strong>
              </div>
              <div>Đơn vị CT: Cty CP Mía Đường Lam Sơn</div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleActivate}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex-shrink-0"
            >
              {busy ? "Đang xác thực..." : "Kích hoạt ngay"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
