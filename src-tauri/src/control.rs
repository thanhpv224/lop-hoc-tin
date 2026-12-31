// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use std::net::UdpSocket;
use std::process::Command;

/// Enables or disables keyboard/mouse input on demand (Windows).
/// Unlike the legacy Python implementation, no permanent low-level hook or 3s reinstall loop is used.
pub fn set_input_locked(locked: bool) -> Result<(), String> {
    #[cfg(windows)]
    unsafe {
        let ok = windows_sys::Win32::UI::Input::KeyboardAndMouse::BlockInput(if locked { 1 } else { 0 });
        if ok == 0 {
            return Err("BlockInput yêu cầu quyền Administrator".to_string());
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
