// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use std::net::UdpSocket;
use std::process::Command;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};

static INPUT_HOOK_ACTIVE: AtomicBool = AtomicBool::new(false);
static INPUT_HOOK_THREAD_ID: AtomicU32 = AtomicU32::new(0);

#[cfg(windows)]
unsafe extern "system" fn low_level_block_proc(
    code: i32,
    wparam: windows_sys::Win32::Foundation::WPARAM,
    lparam: windows_sys::Win32::Foundation::LPARAM,
) -> windows_sys::Win32::Foundation::LRESULT {
    if code >= 0 && INPUT_HOOK_ACTIVE.load(Ordering::Relaxed) {
        return 1; // Swallow mouse/keyboard event while locked
    }
    windows_sys::Win32::UI::WindowsAndMessaging::CallNextHookEx(
        std::ptr::null_mut(),
        code,
        wparam,
        lparam,
    )
}

/// Enables or disables keyboard & mouse input ON DEMAND (Windows).
/// Uses BOTH BlockInput (if elevated) AND an on-demand WH_KEYBOARD_LL + WH_MOUSE_LL hook thread
/// that is ONLY created when locked=true and completely unhooked & terminated when locked=false
/// (0% overhead when unlocked, works even for Standard User accounts!).
pub fn set_input_locked(locked: bool) -> Result<(), String> {
    #[cfg(windows)]
    {
        use windows_sys::Win32::System::Threading::GetCurrentThreadId;
        use windows_sys::Win32::UI::Input::KeyboardAndMouse::BlockInput;
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            GetMessageW, PostThreadMessageW, SetWindowsHookExW, UnhookWindowsHookEx, MSG,
            WH_KEYBOARD_LL, WH_MOUSE_LL, WM_QUIT,
        };

        unsafe {
            let _ = BlockInput(if locked { 1 } else { 0 });
        }

        if locked {
            if !INPUT_HOOK_ACTIVE.swap(true, Ordering::SeqCst) {
                std::thread::spawn(|| unsafe {
                    let tid = GetCurrentThreadId();
                    INPUT_HOOK_THREAD_ID.store(tid, Ordering::SeqCst);

                    let kb_hook = SetWindowsHookExW(
                        WH_KEYBOARD_LL,
                        Some(low_level_block_proc),
                        std::ptr::null_mut(),
                        0,
                    );
                    let ms_hook = SetWindowsHookExW(
                        WH_MOUSE_LL,
                        Some(low_level_block_proc),
                        std::ptr::null_mut(),
                        0,
                    );

                    let mut msg: MSG = std::mem::zeroed();
                    while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
                        if !INPUT_HOOK_ACTIVE.load(Ordering::SeqCst) {
                            break;
                        }
                    }

                    if !kb_hook.is_null() {
                        let _ = UnhookWindowsHookEx(kb_hook);
                    }
                    if !ms_hook.is_null() {
                        let _ = UnhookWindowsHookEx(ms_hook);
                    }
                    INPUT_HOOK_THREAD_ID.store(0, Ordering::SeqCst);
                });
            }
        } else {
            INPUT_HOOK_ACTIVE.store(false, Ordering::SeqCst);
            let tid = INPUT_HOOK_THREAD_ID.load(Ordering::SeqCst);
            if tid != 0 {
                unsafe {
                    let _ = PostThreadMessageW(tid, WM_QUIT, 0, 0);
                }
            }
        }
    }
    #[cfg(not(windows))]
    let _ = locked;
    Ok(())
}

/// Opens a URL or desktop application cleanly on the student PC.
pub fn open_target(target: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        Command::new("cmd")
            .args(["/C", "start", "", target])
            .spawn()
            .map_err(|e| format!("Không thể mở '{target}': {e}"))?;
    }
    #[cfg(not(windows))]
    {
        let _ = target;
    }
    Ok(())
}

/// Toggles outbound Internet access using a dedicated Windows Firewall rule
/// while preserving local LAN classroom connectivity.
pub fn set_internet_blocked(blocked: bool) -> Result<(), String> {
    #[cfg(windows)]
    {
        let rule_name = "LopHocTin_BlockInternet";
        let _ = Command::new("netsh")
            .args(["advfirewall", "firewall", "delete", "rule", &format!("name={rule_name}")])
            .output();

        if blocked {
            let status = Command::new("netsh")
                .args([
                    "advfirewall",
                    "firewall",
                    "add",
                    "rule",
                    &format!("name={rule_name}"),
                    "dir=out",
                    "action=block",
                    "remoteip=0.0.0.0-9.255.255.255,11.0.0.0-126.255.255.255,128.0.0.0-172.15.255.255,172.32.0.0-192.167.255.255,192.169.0.0-223.255.255.255",
                ])
                .status()
                .map_err(|e| e.to_string())?;
            if !status.success() {
                return Err("Không thể bật luật chặn Internet (cần quyền Administrator)".to_string());
            }
        }
    }
    #[cfg(not(windows))]
    let _ = blocked;
    Ok(())
}

/// Powers off or restarts the machine gracefully.
pub fn power_action(restart: bool) -> Result<(), String> {
    #[cfg(windows)]
    {
        let flag = if restart { "/r" } else { "/s" };
        Command::new("shutdown")
            .args([flag, "/t", "5", "/c", "Lớp Học Tin: Giáo viên đã gửi lệnh điều khiển nguồn."])
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(not(windows))]
    let _ = restart;
    Ok(())
}

/// Sends a Wake-on-LAN magic packet for a colon/hyphen-separated MAC address.
pub fn send_wol(mac: &str) -> Result<(), String> {
    let hex_parts: Vec<u8> = mac
        .split(|c| c == ':' || c == '-')
        .filter(|s| !s.is_empty())
        .map(|s| u8::from_str_radix(s, 16))
        .collect::<Result<Vec<_>, _>>()
        .map_err(|_| format!("Địa chỉ MAC không hợp lệ: {mac}"))?;

    if hex_parts.len() != 6 {
        return Err(format!("Địa chỉ MAC phải gồm 6 byte: {mac}"));
    }

    let mut magic = Vec::with_capacity(102);
    magic.extend_from_slice(&[0xFF; 6]);
    for _ in 0..16 {
        magic.extend_from_slice(&hex_parts);
    }

    let sock = UdpSocket::bind("0.0.0.0:0").map_err(|e| e.to_string())?;
    sock.set_broadcast(true).map_err(|e| e.to_string())?;
    sock.send_to(&magic, "255.255.255.255:9")
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Opens Windows Firewall inbound rules for Lớp Học Tin LAN ports (TCP 5600 & UDP 5601).
pub fn open_lan_firewall(tcp_port: u16, udp_port: u16) -> Result<(), String> {
    #[cfg(windows)]
    {
        let _ = Command::new("netsh")
            .args(["advfirewall", "firewall", "delete", "rule", "name=LopHocTin_TCP"])
            .output();
        let _ = Command::new("netsh")
            .args(["advfirewall", "firewall", "delete", "rule", "name=LopHocTin_UDP"])
            .output();

        let tcp = Command::new("netsh")
            .args([
                "advfirewall",
                "firewall",
                "add",
                "rule",
                "name=LopHocTin_TCP",
                "dir=in",
                "action=allow",
                "protocol=TCP",
                &format!("localport={tcp_port}"),
                "profile=any",
            ])
            .status()
            .map_err(|e| e.to_string())?;

        let udp = Command::new("netsh")
            .args([
                "advfirewall",
                "firewall",
                "add",
                "rule",
                "name=LopHocTin_UDP",
                "dir=in",
                "action=allow",
                "protocol=UDP",
                &format!("localport={udp_port}"),
                "profile=any",
            ])
            .status()
            .map_err(|e| e.to_string())?;

        if !tcp.success() || !udp.success() {
            return Err("Cần chạy Lớp Học Tin với quyền Administrator để mở Firewall Windows.".to_string());
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (tcp_port, udp_port);
    }
    Ok(())
}

/// Registers a native Windows Task Scheduler job for Student mode:
/// - Starts automatically when Windows logs in (LogonTrigger)
/// - Watchdog checks every 1 minute (TimeTrigger + Repetition PT1M) with MultipleInstancesPolicy=IgnoreNew
///   so if a student kills the app via Task Manager, Windows automatically relaunches it!
pub fn install_student_autostart() -> Result<(), String> {
    #[cfg(windows)]
    {
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let exe_str = exe.to_string_lossy().replace('&', "&amp;");
        let xml = format!(
            r#"<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo>
    <Author>Pham Van Thanh (thanhpv)</Author>
    <Description>Lop Hoc Tin (May Hoc Sinh): Tu khoi dong cung Windows va tu bat lai neu bi tat.</Description>
  </RegistrationInfo>
  <Triggers>
    <LogonTrigger>
      <Enabled>true</Enabled>
    </LogonTrigger>
    <TimeTrigger>
      <Repetition>
        <Interval>PT1M</Interval>
        <StopAtDurationEnd>false</StopAtDurationEnd>
      </Repetition>
      <StartBoundary>2026-01-01T00:00:00</StartBoundary>
      <Enabled>true</Enabled>
    </TimeTrigger>
  </Triggers>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>
    <RestartOnFailure>
      <Interval>PT1M</Interval>
      <Count>999</Count>
    </RestartOnFailure>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>{exe_str}</Command>
    </Exec>
  </Actions>
</Task>"#
        );

        let xml_path = std::env::temp_dir().join("LopHocTin_AutoStart.xml");
        // Write UTF-16 LE with BOM as required by schtasks /XML
        let mut utf16_bytes = vec![0xFFu8, 0xFEu8];
        for unit in xml.encode_utf16() {
            utf16_bytes.extend_from_slice(&unit.to_le_bytes());
        }
        std::fs::write(&xml_path, utf16_bytes).map_err(|e| e.to_string())?;

        let out = Command::new("schtasks")
            .args([
                "/Create",
                "/TN",
                "LopHocTin_HocSinh",
                "/XML",
                &xml_path.to_string_lossy(),
                "/F",
            ])
            .output()
            .map_err(|e| e.to_string())?;

        let _ = std::fs::remove_file(&xml_path);
        if !out.status.success() {
            return Err("Không thể đăng ký tự khởi động cùng Windows (thử chạy quyền Administrator).".to_string());
        }
    }
    Ok(())
}

/// Removes the Student auto-start/watchdog task when switching back to Teacher mode.
pub fn remove_student_autostart() {
    #[cfg(windows)]
    {
        let _ = Command::new("schtasks")
            .args(["/Delete", "/TN", "LopHocTin_HocSinh", "/F"])
            .output();
    }
}
