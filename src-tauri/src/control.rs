// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use std::net::UdpSocket;
use std::process::Command;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::{Mutex, OnceLock};

static INPUT_HOOK_ACTIVE: AtomicBool = AtomicBool::new(false);
static INPUT_HOOK_THREAD_ID: AtomicU32 = AtomicU32::new(0);
static APP_BLOCKER_ACTIVE: AtomicBool = AtomicBool::new(false);
static BLOCKED_APPS_LIST: OnceLock<Mutex<Vec<String>>> = OnceLock::new();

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

/// Reads the currently focused window title on Windows (pure Win32 API, <0.05ms, zero process spawning)
/// and returns a short friendly app label for the Teacher monitor card.
pub fn get_foreground_app_name() -> String {
    #[cfg(windows)]
    {
        use windows_sys::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowTextW};
        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.is_null() {
                return String::new();
            }
            let mut buf = [0u16; 256];
            let len = GetWindowTextW(hwnd, buf.as_mut_ptr(), buf.len() as i32);
            if len <= 0 {
                return String::new();
            }
            let title = String::from_utf16_lossy(&buf[..len as usize]).trim().to_string();
            if title.is_empty() {
                return String::new();
            }
            let lower = title.to_lowercase();
            let friendly = if lower.contains("word") {
                "Word"
            } else if lower.contains("excel") {
                "Excel"
            } else if lower.contains("powerpoint") {
                "PowerPoint"
            } else if lower.contains("chrome") {
                "Chrome"
            } else if lower.contains("edge") {
                "Edge"
            } else if lower.contains("firefox") {
                "Firefox"
            } else if lower.contains("scratch") {
                "Scratch"
            } else if lower.contains("paint") {
                "Paint"
            } else if lower.contains("notepad") {
                "Notepad"
            } else if lower.contains("visual studio code") {
                "VS Code"
            } else if lower.contains("python") || lower.contains("idle") {
                "Python"
            } else if lower.contains("lớp học tin") {
                "Lớp Học Tin"
            } else {
                ""
            };
            if !friendly.is_empty() {
                return friendly.to_string();
            }
            let short: String = title.chars().take(22).collect();
            return short;
        }
    }
    #[cfg(not(windows))]
    String::new()
}

/// Prevents Windows from turning off the display or entering Sleep/Hibernate while the app runs.
/// Uses zero CPU (pure kernel execution state flag).
pub fn set_keep_awake(enable: bool) {
    #[cfg(windows)]
    {
        use windows_sys::Win32::System::Power::{
            SetThreadExecutionState, ES_CONTINUOUS, ES_DISPLAY_REQUIRED, ES_SYSTEM_REQUIRED,
        };
        unsafe {
            if enable {
                SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED);
            } else {
                SetThreadExecutionState(ES_CONTINUOUS);
            }
        }
    }
    #[cfg(not(windows))]
    let _ = enable;
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct RunningAppInfo {
    pub pid: u32,
    pub name: String,
    pub title: String,
    pub mem_mb: f32,
    pub has_window: bool,
}

fn parse_csv_fields(line: &str) -> Vec<String> {
    let mut fields = Vec::new();
    let mut cur = String::new();
    let mut in_quotes = false;
    let mut chars = line.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '"' {
            if in_quotes && chars.peek() == Some(&'"') {
                cur.push('"');
                let _ = chars.next();
            } else {
                in_quotes = !in_quotes;
            }
        } else if c == ',' && !in_quotes {
            fields.push(cur.trim().to_string());
            cur.clear();
        } else {
            cur.push(c);
        }
    }
    fields.push(cur.trim().to_string());
    fields
}

/// Lists running applications & processes on the Student PC (with window titles & memory usage).
/// Safe, hidden (CREATE_NO_WINDOW), and marks processes that own visible windows first.
pub fn list_running_apps() -> Vec<RunningAppInfo> {
    let mut result = Vec::new();
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;

        let protected = [
            "lop-hoc-tin.exe",
            "system",
            "system idle process",
            "registry",
            "smss.exe",
            "csrss.exe",
            "wininit.exe",
            "winlogon.exe",
            "services.exe",
            "lsass.exe",
            "dwm.exe",
            "svchost.exe",
            "fontdrvhost.exe",
            "memory compression",
        ];

        if let Ok(out) = Command::new("tasklist")
            .args(["/V", "/FO", "CSV", "/NH"])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
        {
            let text = String::from_utf8_lossy(&out.stdout);
            for line in text.lines() {
                let cols = parse_csv_fields(line);
                // tasklist /V /FO CSV columns:
                // 0: Image Name, 1: PID, 2: Session Name, 3: Session#, 4: Mem Usage,
                // 5: Status, 6: User Name, 7: CPU Time, 8: Window Title
                if cols.len() < 9 {
                    continue;
                }
                let name = cols[0].clone();
                let lower = name.to_lowercase();
                if name.is_empty() || protected.contains(&lower.as_str()) {
                    continue;
                }
                let pid = cols[1].parse::<u32>().unwrap_or(0);
                if pid == 0 {
                    continue;
                }
                let mem_kb_str: String = cols[4].chars().filter(|c| c.is_ascii_digit()).collect();
                let mem_kb = mem_kb_str.parse::<f32>().unwrap_or(0.0);
                let mem_mb = ((mem_kb / 1024.0) * 10.0).round() / 10.0;
                let raw_title = cols[8].trim().to_string();
                let has_window = !raw_title.is_empty()
                    && raw_title != "N/A"
                    && !raw_title.eq_ignore_ascii_case("OleMainThreadWndName");

                result.push(RunningAppInfo {
                    pid,
                    name,
                    title: if has_window { raw_title } else { String::new() },
                    mem_mb,
                    has_window,
                });
            }
        }
    }

    result.sort_by(|a, b| {
        b.has_window
            .cmp(&a.has_window)
            .then_with(|| b.mem_mb.partial_cmp(&a.mem_mb).unwrap_or(std::cmp::Ordering::Equal))
    });
    result.truncate(120);
    result
}

/// Remotely terminates a running application on the Student PC by PID or image name (safely blocking system processes).
pub fn kill_student_process(pid: Option<u32>, name: Option<&str>) -> Result<(), String> {
    let protected = [
        "lop-hoc-tin.exe",
        "explorer.exe",
        "csrss.exe",
        "winlogon.exe",
        "lsass.exe",
        "services.exe",
        "svchost.exe",
        "dwm.exe",
        "smss.exe",
    ];
    if let Some(n) = name {
        if protected.contains(&n.trim().to_lowercase().as_str()) {
            return Err(format!("Không cho phép tắt tiến trình hệ thống: {n}"));
        }
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        if let Some(p) = pid {
            if p > 0 {
                let _ = Command::new("taskkill")
                    .args(["/F", "/PID", &p.to_string()])
                    .creation_flags(CREATE_NO_WINDOW)
                    .output();
                return Ok(());
            }
        }
        if let Some(n) = name {
            let clean = n.trim();
            if !clean.is_empty() {
                let _ = Command::new("taskkill")
                    .args(["/F", "/IM", clean])
                    .creation_flags(CREATE_NO_WINDOW)
                    .output();
            }
        }
    }
    Ok(())
}

/// Closes common student practice apps cleanly at the end of a class period (no CMD flash).
pub fn cleanup_student_apps() -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let targets = [
            "WINWORD.EXE",
            "EXCEL.EXE",
            "POWERPNT.EXE",
            "MSACCESS.EXE",
            "mspaint.exe",
            "notepad.exe",
            "wordpad.exe",
            "chrome.exe",
            "msedge.exe",
            "firefox.exe",
            "Scratch 3.exe",
            "Code.exe",
            "pythonw.exe",
            "calc.exe",
        ];
        for app in targets {
            let _ = Command::new("taskkill")
                .args(["/F", "/IM", app])
                .creation_flags(CREATE_NO_WINDOW)
                .output();
        }
    }
    Ok(())
}

/// Opens a URL or desktop application cleanly on the student PC (no black CMD window).
pub fn open_target(target: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        Command::new("cmd")
            .args(["/C", "start", "", target])
            .creation_flags(CREATE_NO_WINDOW)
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

fn normalize_domain(raw: &str) -> String {
    let mut s = raw.trim().to_lowercase();
    if let Some(rest) = s.strip_prefix("https://") {
        s = rest.to_string();
    } else if let Some(rest) = s.strip_prefix("http://") {
        s = rest.to_string();
    }
    if let Some((host, _)) = s.split_once('/') {
        s = host.to_string();
    }
    if let Some((host, _)) = s.split_once(':') {
        s = host.to_string();
    }
    if let Some(rest) = s.strip_prefix("www.") {
        s = rest.to_string();
    }
    s.trim_matches('.').to_string()
}

fn normalize_exe(raw: &str) -> String {
    let mut s = raw.trim().to_lowercase();
    if !s.is_empty() && !s.ends_with(".exe") {
        s.push_str(".exe");
    }
    s
}

/// Applies Website (Windows hosts + DNS flush) and Application/Game blocking policy on the student PC.
/// Allowed lists always take priority over blocked lists.
pub fn apply_web_app_policy(
    enabled: bool,
    blocked_domains: Vec<String>,
    allowed_domains: Vec<String>,
    blocked_apps: Vec<String>,
    allowed_apps: Vec<String>,
) -> Result<(), String> {
    let allowed_doms: Vec<String> = allowed_domains
        .iter()
        .map(|d| normalize_domain(d))
        .filter(|d| !d.is_empty())
        .collect();

    let effective_domains: Vec<String> = if enabled {
        blocked_domains
            .iter()
            .map(|d| normalize_domain(d))
            .filter(|d| !d.is_empty() && d.contains('.'))
            .filter(|d| {
                !allowed_doms
                    .iter()
                    .any(|a| d == a || d.ends_with(&format!(".{a}")))
            })
            .collect()
    } else {
        Vec::new()
    };

    // 1. Apply website filter via Windows hosts file
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        const START_MARKER: &str = "# >>> LOP_HOC_TIN_WEB_FILTER_START";
        const END_MARKER: &str = "# <<< LOP_HOC_TIN_WEB_FILTER_END";

        let hosts_path = std::path::Path::new(r"C:\Windows\System32\drivers\etc\hosts");
        if let Ok(existing) = std::fs::read_to_string(hosts_path) {
            let mut cleaned = Vec::new();
            let mut skipping = false;
            for line in existing.lines() {
                if line.trim() == START_MARKER {
                    skipping = true;
                    continue;
                }
                if line.trim() == END_MARKER {
                    skipping = false;
                    continue;
                }
                if !skipping {
                    cleaned.push(line);
                }
            }
            let mut out = cleaned.join("\r\n");
            if !out.ends_with("\r\n") && !out.is_empty() {
                out.push_str("\r\n");
            }
            if !effective_domains.is_empty() {
                out.push_str(START_MARKER);
                out.push_str("\r\n");
                for dom in &effective_domains {
                    out.push_str(&format!("0.0.0.0 {dom}\r\n"));
                    out.push_str(&format!("0.0.0.0 www.{dom}\r\n"));
                    out.push_str(&format!(":: {dom}\r\n"));
                    out.push_str(&format!(":: www.{dom}\r\n"));
                }
                out.push_str(END_MARKER);
                out.push_str("\r\n");
            }
            let _ = std::fs::write(hosts_path, out);
            let _ = Command::new("ipconfig")
                .args(["/flushdns"])
                .creation_flags(CREATE_NO_WINDOW)
                .output();
        }
    }

    // 2. Apply on-demand application/game process blocker (0% CPU when disabled)
    let protected = [
        "lop-hoc-tin.exe",
        "explorer.exe",
        "dwm.exe",
        "csrss.exe",
        "svchost.exe",
        "winlogon.exe",
        "system",
    ];
    let allowed_app_set: Vec<String> = allowed_apps
        .iter()
        .map(|a| normalize_exe(a))
        .filter(|a| !a.is_empty())
        .collect();

    let effective_apps: Vec<String> = if enabled {
        blocked_apps
            .iter()
            .map(|a| normalize_exe(a))
            .filter(|a| !a.is_empty())
            .filter(|a| !protected.contains(&a.as_str()))
            .filter(|a| !allowed_app_set.iter().any(|ok| ok == a))
            .collect()
    } else {
        Vec::new()
    };

    let list_mutex = BLOCKED_APPS_LIST.get_or_init(|| Mutex::new(Vec::new()));
    if let Ok(mut guard) = list_mutex.lock() {
        *guard = effective_apps.clone();
    }

    if effective_apps.is_empty() {
        APP_BLOCKER_ACTIVE.store(false, Ordering::SeqCst);
        return Ok(());
    }

    #[cfg(windows)]
    {
        if !APP_BLOCKER_ACTIVE.swap(true, Ordering::SeqCst) {
            std::thread::spawn(|| {
                use std::os::windows::process::CommandExt;
                const CREATE_NO_WINDOW: u32 = 0x08000000;

                while APP_BLOCKER_ACTIVE.load(Ordering::SeqCst) {
                    let targets: Vec<String> = BLOCKED_APPS_LIST
                        .get()
                        .and_then(|m| m.lock().ok().map(|g| g.clone()))
                        .unwrap_or_default();

                    if targets.is_empty() {
                        APP_BLOCKER_ACTIVE.store(false, Ordering::SeqCst);
                        break;
                    }

                    if let Ok(out) = Command::new("tasklist")
                        .args(["/FO", "CSV", "/NH"])
                        .creation_flags(CREATE_NO_WINDOW)
                        .output()
                    {
                        let stdout = String::from_utf8_lossy(&out.stdout);
                        let mut to_kill: Vec<String> = Vec::new();
                        for line in stdout.lines() {
                            if let Some(first_col) = line.split(',').next() {
                                let proc_name = first_col.trim().trim_matches('"').to_lowercase();
                                if targets.iter().any(|t| t == &proc_name)
                                    && !to_kill.iter().any(|k| k == &proc_name)
                                {
                                    to_kill.push(proc_name);
                                }
                            }
                        }
                        for proc_name in to_kill {
                            let _ = Command::new("taskkill")
                                .args(["/F", "/IM", &proc_name])
                                .creation_flags(CREATE_NO_WINDOW)
                                .output();
                        }
                    }

                    for _ in 0..10 {
                        if !APP_BLOCKER_ACTIVE.load(Ordering::SeqCst) {
                            break;
                        }
                        std::thread::sleep(std::time::Duration::from_millis(200));
                    }
                }
            });
        }
    }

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

/// Sends a Wake-on-LAN magic packet across ALL local IPv4 adapters (ports 9 and 7, global + subnet broadcast).
pub fn send_wol(mac: &str) -> Result<(), String> {
    let hex_parts: Vec<u8> = mac
        .trim()
        .split(|c| c == ':' || c == '-' || c == ' ')
        .filter(|s| !s.is_empty())
        .map(|s| u8::from_str_radix(s, 16))
        .collect::<Result<Vec<_>, _>>()
        .map_err(|_| format!("Địa chỉ MAC không hợp lệ: {mac}"))?;

    if hex_parts.len() != 6 {
        return Err(format!("Địa chỉ MAC phải gồm 6 cặp hex (VD: AA:BB:CC:DD:EE:FF): {mac}"));
    }

    let mut magic = Vec::with_capacity(102);
    magic.extend_from_slice(&[0xFF; 6]);
    for _ in 0..16 {
        magic.extend_from_slice(&hex_parts);
    }

    // Send on default socket + every local IPv4 interface for multi-NIC Windows labs
    if let Ok(sock) = UdpSocket::bind("0.0.0.0:0") {
        let _ = sock.set_broadcast(true);
        let _ = sock.send_to(&magic, "255.255.255.255:9");
        let _ = sock.send_to(&magic, "255.255.255.255:7");
    }

    if let Ok(ifaces) = local_ip_address::list_afinet_netifas() {
        for (_name, ip) in ifaces {
            if let std::net::IpAddr::V4(v4) = ip {
                if v4.is_loopback() || v4.is_link_local() {
                    continue;
                }
                let o = v4.octets();
                if let Ok(sock) = UdpSocket::bind((v4, 0)) {
                    let _ = sock.set_broadcast(true);
                    let subnet_bcast = std::net::Ipv4Addr::new(o[0], o[1], o[2], 255);
                    let _ = sock.send_to(&magic, (subnet_bcast, 9));
                    let _ = sock.send_to(&magic, (subnet_bcast, 7));
                    let _ = sock.send_to(&magic, (std::net::Ipv4Addr::BROADCAST, 9));
                }
            }
        }
    }
    Ok(())
}

/// Detects the primary active network adapter's MAC address on Windows (e.g. "AA:BB:CC:DD:EE:FF").
pub fn get_primary_mac_address() -> String {
    #[cfg(windows)]
    {
        if let Ok(out) = Command::new("getmac").args(["/fo", "csv", "/nh"]).output() {
            if let Ok(text) = String::from_utf8(out.stdout) {
                for line in text.lines() {
                    // Format: "AA-BB-CC-DD-EE-FF","\Device\Tcpip_{...}"
                    if line.contains("Tcpip") {
                        if let Some(first) = line.split(',').next() {
                            let cleaned = first.trim().trim_matches('"').replace('-', ":").to_uppercase();
                            if cleaned.len() == 17 && cleaned != "00:00:00:00:00:00" {
                                return cleaned;
                            }
                        }
                    }
                }
            }
        }
    }
    String::new()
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

/// Registers DUAL-LAYER Windows Auto-Start for Student mode:
/// 1) HKCU\Software\Microsoft\Windows\CurrentVersion\Run (ALWAYS succeeds even without Admin!)
/// 2) Windows Task Scheduler "LopHocTin_HocSinh" (LogonTrigger + 1-min Watchdog if killed via Task Manager)
pub fn install_student_autostart() -> Result<(), String> {
    #[cfg(windows)]
    {
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let exe_path = exe.to_string_lossy().to_string();

        // Layer 1: HKCU Run Registry (guaranteed to work for Standard Users without Admin)
        let reg_ok = Command::new("reg")
            .args([
                "add",
                r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                "/v",
                "LopHocTin_HocSinh",
                "/t",
                "REG_SZ",
                "/d",
                &format!("\"{exe_path}\""),
                "/f",
            ])
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false);

        // Layer 2: Windows Task Scheduler (Logon + 1-min Watchdog + HighestAvailable so SendInput works in Task Manager!)
        let exe_xml = exe_path.replace('&', "&amp;");
        let build_xml = |run_level: &str| {
            format!(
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
  <Principals>
    <Principal id="Author">
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>{run_level}</RunLevel>
    </Principal>
  </Principals>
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
      <Command>{exe_xml}</Command>
    </Exec>
  </Actions>
</Task>"#
            )
        };

        let try_register_task = |run_level: &str| -> bool {
            let xml = build_xml(run_level);
            let xml_path = std::env::temp_dir().join("LopHocTin_AutoStart.xml");
            let mut utf16_bytes = vec![0xFFu8, 0xFEu8];
            for unit in xml.encode_utf16() {
                utf16_bytes.extend_from_slice(&unit.to_le_bytes());
            }
            if std::fs::write(&xml_path, utf16_bytes).is_ok() {
                let ok = Command::new("schtasks")
                    .args([
                        "/Create",
                        "/TN",
                        "LopHocTin_HocSinh",
                        "/XML",
                        &xml_path.to_string_lossy(),
                        "/F",
                    ])
                    .output()
                    .map(|o| o.status.success())
                    .unwrap_or(false);
                let _ = std::fs::remove_file(&xml_path);
                ok
            } else {
                false
            }
        };

        let task_ok = try_register_task("HighestAvailable") || try_register_task("LeastPrivilege");

        if !reg_ok && !task_ok {
            return Err("Không thể đăng ký tự khởi động cùng Windows.".to_string());
        }
    }
    Ok(())
}

/// Removes BOTH HKCU Run Registry and Task Scheduler entry when switching back to Teacher mode.
pub fn remove_student_autostart() {
    #[cfg(windows)]
    {
        let _ = Command::new("reg")
            .args([
                "delete",
                r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                "/v",
                "LopHocTin_HocSinh",
                "/f",
            ])
            .output();
        let _ = Command::new("schtasks")
            .args(["/Delete", "/TN", "LopHocTin_HocSinh", "/F"])
            .output();
    }
}

/// Injects remote mouse or keyboard events on the Student PC using Windows SendInput.
/// Coordinates x, y are normalized in [0.0, 1.0] so they work accurately on any resolution/DPI.
pub fn inject_remote_input(payload: &serde_json::Value) {
    #[cfg(windows)]
    {
        use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
            SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, INPUT_MOUSE, KEYBDINPUT,
            KEYEVENTF_KEYUP, KEYEVENTF_UNICODE, MOUSEEVENTF_ABSOLUTE, MOUSEEVENTF_LEFTDOWN,
            MOUSEEVENTF_LEFTUP, MOUSEEVENTF_MIDDLEDOWN, MOUSEEVENTF_MIDDLEUP, MOUSEEVENTF_MOVE,
            MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP, MOUSEEVENTF_WHEEL, MOUSEINPUT,
        };

        let kind = payload.get("kind").and_then(|v| v.as_str()).unwrap_or("");
        let send_one = |input: INPUT| unsafe {
            SendInput(1, &input, std::mem::size_of::<INPUT>() as i32);
        };

        match kind {
            "mouse_move" | "mouse_down" | "mouse_up" => {
                let x = payload.get("x").and_then(|v| v.as_f64()).unwrap_or(0.0).clamp(0.0, 1.0);
                let y = payload.get("y").and_then(|v| v.as_f64()).unwrap_or(0.0).clamp(0.0, 1.0);
                let dx = (x * 65535.0).round() as i32;
                let dy = (y * 65535.0).round() as i32;
                let btn = payload.get("button").and_then(|v| v.as_u64()).unwrap_or(0);

                let mut flags = MOUSEEVENTF_MOVE | MOUSEEVENTF_ABSOLUTE;
                if kind == "mouse_down" {
                    flags |= match btn {
                        2 => MOUSEEVENTF_RIGHTDOWN,
                        1 => MOUSEEVENTF_MIDDLEDOWN,
                        _ => MOUSEEVENTF_LEFTDOWN,
                    };
                } else if kind == "mouse_up" {
                    flags |= match btn {
                        2 => MOUSEEVENTF_RIGHTUP,
                        1 => MOUSEEVENTF_MIDDLEUP,
                        _ => MOUSEEVENTF_LEFTUP,
                    };
                }

                send_one(INPUT {
                    r#type: INPUT_MOUSE,
                    Anonymous: INPUT_0 {
                        mi: MOUSEINPUT {
                            dx,
                            dy,
                            mouseData: 0,
                            dwFlags: flags,
                            time: 0,
                            dwExtraInfo: 0,
                        },
                    },
                });
            }
            "mouse_wheel" => {
                let delta = payload.get("delta").and_then(|v| v.as_i64()).unwrap_or(0) as i32;
                send_one(INPUT {
                    r#type: INPUT_MOUSE,
                    Anonymous: INPUT_0 {
                        mi: MOUSEINPUT {
                            dx: 0,
                            dy: 0,
                            mouseData: delta as u32,
                            dwFlags: MOUSEEVENTF_WHEEL,
                            time: 0,
                            dwExtraInfo: 0,
                        },
                    },
                });
            }
            "key_down" | "key_up" => {
                let up_flag = if kind == "key_up" { KEYEVENTF_KEYUP } else { 0 };
                // Prefer Unicode injection for printable characters (supports Vietnamese!)
                if let Some(text) = payload.get("text").and_then(|v| v.as_str()) {
                    if kind == "key_down" {
                        for code_unit in text.encode_utf16() {
                            send_one(INPUT {
                                r#type: INPUT_KEYBOARD,
                                Anonymous: INPUT_0 {
                                    ki: KEYBDINPUT {
                                        wVk: 0,
                                        wScan: code_unit,
                                        dwFlags: KEYEVENTF_UNICODE,
                                        time: 0,
                                        dwExtraInfo: 0,
                                    },
                                },
                            });
                            send_one(INPUT {
                                r#type: INPUT_KEYBOARD,
                                Anonymous: INPUT_0 {
                                    ki: KEYBDINPUT {
                                        wVk: 0,
                                        wScan: code_unit,
                                        dwFlags: KEYEVENTF_UNICODE | KEYEVENTF_KEYUP,
                                        time: 0,
                                        dwExtraInfo: 0,
                                    },
                                },
                            });
                        }
                        return;
                    }
                }
                if let Some(vk) = payload.get("vk").and_then(|v| v.as_u64()) {
                    send_one(INPUT {
                        r#type: INPUT_KEYBOARD,
                        Anonymous: INPUT_0 {
                            ki: KEYBDINPUT {
                                wVk: vk as u16,
                                wScan: 0,
                                dwFlags: up_flag,
                                time: 0,
                                dwExtraInfo: 0,
                            },
                        },
                    });
                }
            }
            "key_combo" => {
                // Sends a modifier + key press cleanly (e.g. Ctrl+C, Ctrl+V, Alt+Tab)
                if let Some(vks) = payload.get("vks").and_then(|v| v.as_array()) {
                    let keys: Vec<u16> = vks.iter().filter_map(|x| x.as_u64().map(|n| n as u16)).collect();
                    for &vk in &keys {
                        send_one(INPUT {
                            r#type: INPUT_KEYBOARD,
                            Anonymous: INPUT_0 {
                                ki: KEYBDINPUT { wVk: vk, wScan: 0, dwFlags: 0, time: 0, dwExtraInfo: 0 },
                            },
                        });
                    }
                    for &vk in keys.iter().rev() {
                        send_one(INPUT {
                            r#type: INPUT_KEYBOARD,
                            Anonymous: INPUT_0 {
                                ki: KEYBDINPUT {
                                    wVk: vk,
                                    wScan: 0,
                                    dwFlags: KEYEVENTF_KEYUP,
                                    time: 0,
                                    dwExtraInfo: 0,
                                },
                            },
                        });
                    }
                }
            }
            _ => {}
        }
    }
    #[cfg(not(windows))]
    let _ = payload;
}
