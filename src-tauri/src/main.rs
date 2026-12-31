// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: Phạm Văn Thành (thanhpv) — Zalo: 0962999920

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // Prevent duplicate instances when Windows Startup + Task Scheduler Watchdog both trigger
    #[cfg(windows)]
    let _single_instance_guard = {
        use windows_sys::Win32::Foundation::{GetLastError, ERROR_ALREADY_EXISTS};
        use windows_sys::Win32::System::Threading::CreateMutexW;

        let name: Vec<u16> = "Local\\LopHocTin_SingleInstance_thanhpv\0"
            .encode_utf16()
            .collect();
        unsafe {
            let handle = CreateMutexW(std::ptr::null(), 0, name.as_ptr());
            if !handle.is_null() && GetLastError() == ERROR_ALREADY_EXISTS {
                return;
            }
            handle
        }
    };

    lop_hoc_tin_lib::run()
}
