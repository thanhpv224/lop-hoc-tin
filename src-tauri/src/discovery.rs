// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Reliable 2-Way Multi-NIC LAN Auto-Discovery
// Author: thanhpv

use crate::protocol::{DEFAULT_TCP_PORT, DEFAULT_UDP_PORT};
use local_ip_address::list_afinet_netifas;
use serde::{Deserialize, Serialize};
use std::net::{IpAddr, Ipv4Addr, SocketAddrV4};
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
    pub teacher_ip: String,
    pub tcp_port: u16,
}

const PROBE_MAGIC: &[u8] = b"LHT_WHO_IS_TEACHER";

/// Collects all non-loopback IPv4 addresses on this machine.
fn local_ipv4s() -> Vec<Ipv4Addr> {
    let mut ips = Vec::new();
    if let Ok(ifaces) = list_afinet_netifas() {
        for (_name, ip) in ifaces {
            if let IpAddr::V4(v4) = ip {
                if !v4.is_loopback() && !v4.is_link_local() {
                    ips.push(v4);
                }
            }
        }
    }
    if ips.is_empty() {
        if let Ok(IpAddr::V4(v4)) = local_ip_address::local_ip() {
            ips.push(v4);
        }
    }
    ips
}

/// Teacher 2-way LAN discovery:
/// 1) Broadcasts beacon every 2s across EVERY local IPv4 adapter (both 255.255.255.255 and x.x.x.255).
/// 2) Listens on UDP 5601 for active Student PROBE_MAGIC packets and replies directly via unicast!
///    (Works even when Student PC firewall blocks incoming broadcast packets.)
pub async fn run_teacher_beacon(teacher_name: String, tcp_port: u16, running: Arc<AtomicBool>) {
    // Task A: Active responder listening on UDP DEFAULT_UDP_PORT for Student probes
    let r_running = running.clone();
    let r_name = teacher_name.clone();
    tokio::spawn(async move {
        let Ok(listen_sock) = UdpSocket::bind(format!("0.0.0.0:{DEFAULT_UDP_PORT}")).await else {
            return;
        };
        let mut buf = [0u8; 256];
        while r_running.load(Ordering::Relaxed) {
            match tokio::time::timeout(Duration::from_secs(1), listen_sock.recv_from(&mut buf)).await
            {
                Ok(Ok((len, peer))) => {
                    if &buf[..len] == PROBE_MAGIC {
                        let best_ip = match peer.ip() {
                            IpAddr::V4(peer_v4) => {
                                let po = peer_v4.octets();
                                local_ipv4s()
                                    .into_iter()
                                    .find(|ip| {
                                        let o = ip.octets();
                                        o[0] == po[0] && o[1] == po[1] && o[2] == po[2]
                                    })
                                    .or_else(|| local_ipv4s().into_iter().next())
                                    .unwrap_or(Ipv4Addr::LOCALHOST)
                            }
                            _ => local_ipv4s().into_iter().next().unwrap_or(Ipv4Addr::LOCALHOST),
                        };
                        let ann = BeaconAnnouncement {
                            app: "LopHocTin".to_string(),
                            version: "1.1.0".to_string(),
                            teacher_name: r_name.clone(),
                            teacher_ip: best_ip.to_string(),
                            tcp_port,
                        };
                        if let Ok(payload) = serde_json::to_vec(&ann) {
                            let _ = listen_sock.send_to(&payload, peer).await;
                        }
                    }
                }
                _ => continue,
            }
        }
    });

    // Task B: Periodic multi-NIC broadcast beacon (every 2s)
    while running.load(Ordering::Relaxed) {
        let ips = local_ipv4s();
        for ip in ips {
            let o = ip.octets();
            let subnet_bcast = SocketAddrV4::new(Ipv4Addr::new(o[0], o[1], o[2], 255), DEFAULT_UDP_PORT);
            let global_bcast = SocketAddrV4::new(Ipv4Addr::BROADCAST, DEFAULT_UDP_PORT);

            let ann = BeaconAnnouncement {
                app: "LopHocTin".to_string(),
                version: "1.1.0".to_string(),
                teacher_name: teacher_name.clone(),
                teacher_ip: ip.to_string(),
                tcp_port,
            };
            let Ok(payload) = serde_json::to_vec(&ann) else {
                continue;
            };

            if let Ok(sock) = UdpSocket::bind(SocketAddrV4::new(ip, 0)).await {
                let _ = sock.set_broadcast(true);
                let _ = sock.send_to(&payload, subnet_bcast).await;
                let _ = sock.send_to(&payload, global_bcast).await;
            }
        }
        tokio::time::sleep(Duration::from_secs(2)).await;
    }
}

/// Student 2-way LAN discovery:
/// Sends active UDP probe on every local IPv4 adapter AND listens for unicast reply or beacon.
/// Zero 254-thread scanning, works reliably across multi-NIC Windows machines!
pub async fn discover_teacher(timeout_secs: u64) -> Result<(String, u16), String> {
    let sock = UdpSocket::bind("0.0.0.0:0")
        .await
        .map_err(|e| format!("Không thể tạo socket UDP tìm giáo viên: {e}"))?;
    let _ = sock.set_broadcast(true);

    // Send active probe to both 255.255.255.255 and each local /24 subnet broadcast
    let global_target = SocketAddrV4::new(Ipv4Addr::BROADCAST, DEFAULT_UDP_PORT);
    let _ = sock.send_to(PROBE_MAGIC, global_target).await;
    for ip in local_ipv4s() {
        let o = ip.octets();
        let subnet_target = SocketAddrV4::new(Ipv4Addr::new(o[0], o[1], o[2], 255), DEFAULT_UDP_PORT);
        let _ = sock.send_to(PROBE_MAGIC, subnet_target).await;
    }

    // Wait for Teacher unicast reply on our ephemeral port
    let mut buf = [0u8; 1024];
    if let Ok(Ok((len, addr))) =
        tokio::time::timeout(Duration::from_secs(timeout_secs.min(3)), sock.recv_from(&mut buf))
            .await
    {
        if let Ok(ann) = serde_json::from_slice::<BeaconAnnouncement>(&buf[..len]) {
            if ann.app == "LopHocTin" {
                let ip = if !ann.teacher_ip.is_empty() {
                    ann.teacher_ip
                } else {
                    addr.ip().to_string()
                };
                return Ok((ip, ann.tcp_port));
            }
        }
    }

    // Fallback: passive listen on DEFAULT_UDP_PORT for Teacher periodic beacon
    if let Ok(passive) = UdpSocket::bind(format!("0.0.0.0:{DEFAULT_UDP_PORT}")).await {
        if let Ok(Ok((len, addr))) =
            tokio::time::timeout(Duration::from_secs(timeout_secs), passive.recv_from(&mut buf))
                .await
        {
            if let Ok(ann) = serde_json::from_slice::<BeaconAnnouncement>(&buf[..len]) {
                if ann.app == "LopHocTin" {
                    let ip = if !ann.teacher_ip.is_empty() {
                        ann.teacher_ip
                    } else {
                        addr.ip().to_string()
                    };
                    return Ok((ip, ann.tcp_port));
                }
            }
            return Ok((addr.ip().to_string(), DEFAULT_TCP_PORT));
        }
    }

    Err("Chưa tìm thấy máy giáo viên trong mạng LAN (kiểm tra Firewall cổng UDP 5601)".to_string())
}
