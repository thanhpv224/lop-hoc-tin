// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use crate::protocol::{DEFAULT_TCP_PORT, DEFAULT_UDP_PORT};
use serde::{Deserialize, Serialize};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};
use std::time::Duration;
use tokio::net::UdpSocket;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BeaconAnnouncement {
    pub app: String,
    pub version: String,
    pub teacher_name: String,
    pub tcp_port: u16,
}

/// Teacher UDP discovery beacon.
/// Reuses a single UDP socket instead of recreating/closing sockets every 2 seconds.
pub async fn run_teacher_beacon(teacher_name: String, tcp_port: u16, running: Arc<AtomicBool>) {
    let Ok(sock) = UdpSocket::bind("0.0.0.0:0").await else {
        return;
    };
    let _ = sock.set_broadcast(true);

    let payload = serde_json::to_vec(&BeaconAnnouncement {
        app: "LopHocTin".to_string(),
        version: "1.0.0".to_string(),
        teacher_name,
        tcp_port,
    })
    .unwrap_or_default();

    let target = format!("255.255.255.255:{DEFAULT_UDP_PORT}");
    while running.load(Ordering::Relaxed) {
        let _ = sock.send_to(&payload, &target).await;
        tokio::time::sleep(Duration::from_secs(2)).await;
    }
}

/// Student listens passively for Teacher UDP beacon — zero 254-thread port scanning!
pub async fn discover_teacher(timeout_secs: u64) -> Result<(String, u16), String> {
    let sock = UdpSocket::bind(format!("0.0.0.0:{DEFAULT_UDP_PORT}"))
        .await
        .map_err(|e| format!("Không thể mở cổng UDP {DEFAULT_UDP_PORT}: {e}"))?;

    let mut buf = [0u8; 1024];
    let res = tokio::time::timeout(Duration::from_secs(timeout_secs), sock.recv_from(&mut buf))
        .await
        .map_err(|_| "Hết thời gian chờ tìm máy giáo viên trong mạng LAN".to_string())?
        .map_err(|e| e.to_string())?;

    let (len, addr) = res;
    if let Ok(ann) = serde_json::from_slice::<BeaconAnnouncement>(&buf[..len]) {
        if ann.app == "LopHocTin" {
            return Ok((addr.ip().to_string(), ann.tcp_port));
        }
    }
    Ok((addr.ip().to_string(), DEFAULT_TCP_PORT))
}
