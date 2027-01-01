// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use crate::control::{
    apply_web_app_policy, cleanup_student_apps, get_foreground_app_name, get_primary_mac_address,
    inject_remote_input, kill_student_process, list_running_apps, open_target, power_action,
    set_input_locked, set_internet_blocked,
};
use crate::discovery::discover_teacher;
use crate::files::{desktop_dir, zip_folder_to_bytes};
use crate::protocol::{CryptoChannel, PacketHeader};
use crate::screen::capture_jpeg;
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use sha2::{Digest, Sha256};
use std::fs;
use std::process::Command;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};
use tokio::net::TcpStream;
use tokio::sync::mpsc;

fn wake_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.maximize();
        let _ = win.set_focus();
    }
}

pub struct StudentAgent {
    running: Arc<AtomicBool>,
    outgoing_tx: Arc<tokio::sync::RwLock<Option<mpsc::Sender<(PacketHeader, Vec<u8>)>>>>,
}

impl StudentAgent {
    pub fn new() -> Self {
        Self {
            running: Arc::new(AtomicBool::new(false)),
            outgoing_tx: Arc::new(tokio::sync::RwLock::new(None)),
        }
    }

    pub async fn start(
        &self,
        app: AppHandle,
        teacher_ip: String,
        port: u16,
        passphrase: String,
        machine_name: String,
        student_name: String,
    ) -> Result<(), String> {
        if self.running.swap(true, Ordering::SeqCst) {
            return Ok(());
        }

        let running = self.running.clone();
        let out_slot = self.outgoing_tx.clone();
        let crypto = CryptoChannel::from_passphrase(&passphrase);

        tokio::spawn(async move {
            while running.load(Ordering::Relaxed) {
                let target = if teacher_ip.trim().is_empty() {
                    match discover_teacher(5).await {
                        Ok((ip, p)) => format!("{ip}:{p}"),
                        Err(_) => {
                            tokio::time::sleep(Duration::from_secs(2)).await;
                            continue;
                        }
                    }
                } else {
                    format!("{}:{port}", teacher_ip.trim())
                };

                let Ok(stream) = TcpStream::connect(&target).await else {
                    let _ = app.emit("student-status", serde_json::json!({ "connected": false, "target": target }));
                    tokio::time::sleep(Duration::from_secs(3)).await;
                    continue;
                };
                let _ = stream.set_nodelay(true);
                let _ = app.emit("student-status", serde_json::json!({ "connected": true, "target": target }));

                let (mut reader, mut writer) = stream.into_split();
                let (tx, mut rx) = mpsc::channel::<(PacketHeader, Vec<u8>)>(16);
                *out_slot.write().await = Some(tx.clone());

                // Send hello handshake including primary MAC address for Wake-on-LAN registry
                let my_mac = get_primary_mac_address();
                let _ = tx
                    .send((
                        PacketHeader {
                            cmd: "hello".to_string(),
                            payload: serde_json::json!({
                                "machine_name": machine_name,
                                "student_name": student_name,
                                "mac_address": my_mac
                            }),
                        },
                        Vec::new(),
                    ))
                    .await;

                // Writer task
                let w_crypto = crypto.clone();
                let w_task = tokio::spawn(async move {
                    while let Some((h, b)) = rx.recv().await {
                        if w_crypto.write_packet(&mut writer, &h, &b).await.is_err() {
                            break;
                        }
                    }
                });

                // Adaptive thumbnail (480px q72), HD zoom (1920px q90), and Sharp Remote Control (1920px q90 ~7 FPS)
                let t_tx = tx.clone();
                let t_running = running.clone();
                let hd_mode = Arc::new(AtomicBool::new(false));
                let fast_mode = Arc::new(AtomicBool::new(false));
                let t_hd = hd_mode.clone();
                let t_fast = fast_mode.clone();
                let thumb_task = tokio::spawn(async move {
                    while t_running.load(Ordering::Relaxed) {
                        if t_hd.load(Ordering::Relaxed) {
                            let is_fast = t_fast.load(Ordering::Relaxed);
                            let (w, q, delay_ms) = if is_fast {
                                // Native Full HD 1920px + JPEG quality 90 for crystal-clear remote control text & icons
                                (1920u32, 90u8, 140u64)
                            } else {
                                (1920u32, 90u8, 350u64)
                            };
                            if let Ok(Ok(jpg)) =
                                tokio::task::spawn_blocking(move || capture_jpeg(w, q)).await
                            {
                                if t_tx
                                    .try_send((
                                        PacketHeader {
                                            cmd: "hd_frame".to_string(),
                                            payload: serde_json::json!({}),
                                        },
                                        jpg,
                                    ))
                                    .is_err()
                                {
                                    break;
                                }
                            }
                            tokio::time::sleep(Duration::from_millis(delay_ms)).await;
                        } else {
                            let active_app = get_foreground_app_name();
                            if let Ok(Ok(jpg)) =
                                tokio::task::spawn_blocking(|| capture_jpeg(480, 70)).await
                            {
                                if t_tx
                                    .try_send((
                                        PacketHeader {
                                            cmd: "thumb".to_string(),
                                            payload: serde_json::json!({ "active_app": active_app }),
                                        },
                                        jpg,
                                    ))
                                    .is_err()
                                {
                                    break;
                                }
                            }
                            tokio::time::sleep(Duration::from_millis(2500)).await;
                        }
                    }
                });

                // Event-driven command receiver — ZERO 100Hz UI polling!
                while let Ok(pkt) = crypto.read_packet(&mut reader).await {
                    match pkt.header.cmd.as_str() {
                        "watch_hd" => {
                            let on = pkt.header.payload.get("on").and_then(|v| v.as_bool()).unwrap_or(false);
                            let fast = pkt.header.payload.get("fast").and_then(|v| v.as_bool()).unwrap_or(false);
                            hd_mode.store(on, Ordering::SeqCst);
                            fast_mode.store(on && fast, Ordering::SeqCst);
                        }
                        "remote_input" => {
                            inject_remote_input(&pkt.header.payload);
                        }
                        "verify_admin_result" => {
                            let _ = app.emit("student-admin-verify", pkt.header.payload.clone());
                        }
                        "broadcast_frame" => {
                            wake_window(&app);
                            let b64 = B64.encode(&pkt.binary);
                            let _ = app.emit("broadcast-frame", b64);
                        }
                        "broadcast_stop" => {
                            let _ = app.emit("broadcast-stop", ());
                        }
                        "lock" => {
                            let on = pkt.header.payload.get("on").and_then(|v| v.as_bool()).unwrap_or(true);
                            if on {
                                wake_window(&app);
                            }
                            let _ = set_input_locked(on);
                            let _ = app.emit("student-lock", on);
                        }
                        "input_lock" => {
                            let on = pkt.header.payload.get("on").and_then(|v| v.as_bool()).unwrap_or(true);
                            let _ = set_input_locked(on);
                            let _ = app.emit("student-input-lock", on);
                        }
                        "internet" => {
                            let block = pkt.header.payload.get("block").and_then(|v| v.as_bool()).unwrap_or(true);
                            let _ = set_internet_blocked(block);
                        }
                        "web_app_policy" => {
                            let enabled = pkt
                                .header
                                .payload
                                .get("enabled")
                                .and_then(|v| v.as_bool())
                                .unwrap_or(true);
                            let extract_list = |key: &str| -> Vec<String> {
                                pkt.header
                                    .payload
                                    .get(key)
                                    .and_then(|v| v.as_array())
                                    .map(|arr| {
                                        arr.iter()
                                            .filter_map(|x| x.as_str().map(|s| s.to_string()))
                                            .collect()
                                    })
                                    .unwrap_or_default()
                            };
                            let blocked_domains = extract_list("blocked_domains");
                            let allowed_domains = extract_list("allowed_domains");
                            let blocked_apps = extract_list("blocked_apps");
                            let allowed_apps = extract_list("allowed_apps");
                            let _ = tokio::task::spawn_blocking(move || {
                                let _ = apply_web_app_policy(
                                    enabled,
                                    blocked_domains,
                                    allowed_domains,
                                    blocked_apps,
                                    allowed_apps,
                                );
                            })
                            .await;
                        }
                        "open" => {
                            if let Some(t) = pkt.header.payload.get("target").and_then(|v| v.as_str()) {
                                let _ = open_target(t);
                            }
                        }
                        "message" => {
                            if let Some(text) = pkt.header.payload.get("text").and_then(|v| v.as_str()) {
                                wake_window(&app);
                                let _ = app.emit("teacher-message", text.to_string());
                            }
                        }
                        "send_file" => {
                            if let Some(name) = pkt.header.payload.get("name").and_then(|v| v.as_str()) {
                                let dest_dir = desktop_dir().join("Tài liệu học");
                                let _ = fs::create_dir_all(&dest_dir);
                                let _ = fs::write(dest_dir.join(name), &pkt.binary);
                                wake_window(&app);
                                let _ = app.emit(
                                    "teacher-message",
                                    format!("Đã nhận tài liệu: {name} (lưu tại Desktop\\Tài liệu học)"),
                                );
                            }
                        }
                        "create_folders" => {
                            let default_folders = vec![
                                "Tài liệu học".to_string(),
                                "Bài tập HS làm".to_string(),
                            ];
                            let folders: Vec<String> = pkt
                                .header
                                .payload
                                .get("folders")
                                .and_then(|v| v.as_array())
                                .map(|arr| {
                                    arr.iter()
                                        .filter_map(|x| x.as_str().map(|s| s.trim().to_string()))
                                        .filter(|s| {
                                            !s.is_empty()
                                                && !s.contains("..")
                                                && !s.contains('\\')
                                                && !s.contains('/')
                                        })
                                        .collect::<Vec<_>>()
                                })
                                .filter(|v| !v.is_empty())
                                .unwrap_or(default_folders);

                            let desktop = desktop_dir();
                            let mut created = Vec::new();
                            for name in &folders {
                                if fs::create_dir_all(desktop.join(name)).is_ok() {
                                    created.push(name.clone());
                                }
                            }
                            let _ = tx
                                .send((
                                    PacketHeader {
                                        cmd: "folders_created".to_string(),
                                        payload: serde_json::json!({ "folders": created }),
                                    },
                                    Vec::new(),
                                ))
                                .await;
                        }
                        "collect_work" => {
                            let folder = pkt
                                .header
                                .payload
                                .get("folder")
                                .and_then(|v| v.as_str())
                                .unwrap_or("Bài tập HS làm")
                                .to_string();
                            let desktop = desktop_dir();
                            let mut src = desktop.join(&folder);
                            if !src.exists() && folder == "Bài tập HS làm" {
                                let legacy = desktop.join("Bài tập học sinh làm");
                                if legacy.exists() {
                                    src = legacy;
                                } else {
                                    let _ = fs::create_dir_all(&src);
                                }
                            } else if !src.exists() {
                                let _ = fs::create_dir_all(&src);
                            }
                            if let Ok(Ok(zip_bytes)) =
                                tokio::task::spawn_blocking(move || zip_folder_to_bytes(&src)).await
                            {
                                let _ = tx
                                    .send((
                                        PacketHeader {
                                            cmd: "work_zip".to_string(),
                                            payload: serde_json::json!({ "folder": folder }),
                                        },
                                        zip_bytes,
                                    ))
                                    .await;
                            }
                        }
                        "online_update" => {
                            let _ = app.emit("student-online-update", ());
                        }
                        "license_sync" => {
                            if let Some(teacher_key) =
                                pkt.header.payload.get("key").and_then(|v| v.as_str())
                            {
                                if let Ok(status) =
                                    crate::license::activate_from_teacher_key(teacher_key)
                                {
                                    let _ = app.emit("student-license-updated", &status);
                                    let _ = tx
                                        .send((
                                            PacketHeader {
                                                cmd: "license_sync_ok".to_string(),
                                                payload: serde_json::json!({
                                                    "licensee": status.licensee,
                                                }),
                                            },
                                            Vec::new(),
                                        ))
                                        .await;
                                }
                            }
                        }
                        "lan_update" => {
                            let filename = pkt
                                .header
                                .payload
                                .get("filename")
                                .and_then(|v| v.as_str())
                                .unwrap_or("LopHocTin_Update.msi");
                            let expected_sha = pkt
                                .header
                                .payload
                                .get("sha256")
                                .and_then(|v| v.as_str())
                                .unwrap_or("");

                            let mut hasher = Sha256::new();
                            hasher.update(&pkt.binary);
                            let actual_sha = format!("{:x}", hasher.finalize());

                            if !expected_sha.is_empty() && actual_sha == expected_sha {
                                let tmp_path = std::env::temp_dir().join(format!("LopHocTin_{filename}"));
                                if fs::write(&tmp_path, &pkt.binary).is_ok() {
                                    let _ = app.emit(
                                        "teacher-message",
                                        "Đang tự động nâng cấp Lớp Học Tin từ máy giáo viên...",
                                    );
                                    #[cfg(windows)]
                                    {
                                        if filename.to_lowercase().ends_with(".msi") {
                                            let _ = Command::new("msiexec")
                                                .args(["/i", &tmp_path.to_string_lossy(), "/qn", "/norestart"])
                                                .spawn();
                                        } else {
                                            let _ = Command::new(&tmp_path).arg("/S").spawn();
                                        }
                                    }
                                }
                            }
                        }
                        "exam_start" => {
                            wake_window(&app);
                            let _ = app.emit("student-exam-start", pkt.header.payload.clone());
                        }
                        "exam_stop" => {
                            let _ = app.emit("student-exam-stop", ());
                        }
                        "game_start" => {
                            wake_window(&app);
                            let _ = app.emit("student-game-start", pkt.header.payload.clone());
                        }
                        "game_stop" => {
                            let _ = app.emit("student-game-stop", ());
                        }
                        "practice_timer" => {
                            let secs = pkt
                                .header
                                .payload
                                .get("seconds")
                                .and_then(|v| v.as_u64())
                                .unwrap_or(0);
                            if secs > 0 {
                                wake_window(&app);
                            }
                            let _ = app.emit("student-timer", pkt.header.payload.clone());
                        }
                        "pinned_links" => {
                            let _ = app.emit("student-pinned-links", pkt.header.payload.clone());
                        }
                        "award_star" => {
                            wake_window(&app);
                            let _ = app.emit("student-award-star", pkt.header.payload.clone());
                        }
                        "picker_start" => {
                            wake_window(&app);
                            let _ = app.emit("student-picker-start", pkt.header.payload.clone());
                        }
                        "picker_stop" => {
                            let _ = app.emit("student-picker-stop", ());
                        }
                        "checkin_start" => {
                            wake_window(&app);
                            let _ = app.emit("student-checkin-start", pkt.header.payload.clone());
                        }
                        "checkin_stop" => {
                            let _ = app.emit("student-checkin-stop", ());
                        }
                        "cleanup_apps" => {
                            let _ = tokio::task::spawn_blocking(cleanup_student_apps).await;
                            let _ = app.emit(
                                "teacher-message",
                                "Giáo viên đã dọn dẹp các ứng dụng thực hành cuối tiết.",
                            );
                        }
                        "list_processes" => {
                            if let Ok(list) = tokio::task::spawn_blocking(list_running_apps).await {
                                let _ = tx
                                    .send((
                                        PacketHeader {
                                            cmd: "process_list".to_string(),
                                            payload: serde_json::json!({ "processes": list }),
                                        },
                                        Vec::new(),
                                    ))
                                    .await;
                            }
                        }
                        "kill_process" => {
                            let pid = pkt
                                .header
                                .payload
                                .get("pid")
                                .and_then(|v| v.as_u64())
                                .map(|n| n as u32);
                            let name = pkt
                                .header
                                .payload
                                .get("name")
                                .and_then(|v| v.as_str())
                                .map(|s| s.to_string());
                            let _ = tokio::task::spawn_blocking(move || {
                                let _ = kill_student_process(pid, name.as_deref());
                            })
                            .await;
                            // Immediately send refreshed process list back to Teacher
                            if let Ok(list) = tokio::task::spawn_blocking(list_running_apps).await {
                                let _ = tx
                                    .send((
                                        PacketHeader {
                                            cmd: "process_list".to_string(),
                                            payload: serde_json::json!({ "processes": list }),
                                        },
                                        Vec::new(),
                                    ))
                                    .await;
                            }
                        }
                        "shutdown" => {
                            let _ = power_action(false);
                        }
                        "restart" => {
                            let _ = power_action(true);
                        }
                        _ => {}
                    }
                }

                thumb_task.abort();
                w_task.abort();
                *out_slot.write().await = None;
                let _ = set_input_locked(false);
                let _ = app.emit("broadcast-stop", ());
                let _ = app.emit("student-lock", false);
                let _ = app.emit("student-input-lock", false);
                let _ = app.emit("student-status", serde_json::json!({ "connected": false }));
                tokio::time::sleep(Duration::from_secs(2)).await;
            }
        });

        Ok(())
    }

    pub async fn stop(&self) {
        self.running.store(false, Ordering::SeqCst);
        *self.outgoing_tx.write().await = None;
    }

    pub async fn raise_hand(&self, on: bool) -> Result<(), String> {
        self.send_event("raise_hand", serde_json::json!({ "on": on }))
            .await
    }

    pub async fn send_event(&self, cmd: &str, payload: serde_json::Value) -> Result<(), String> {
        if let Some(tx) = self.outgoing_tx.read().await.as_ref() {
            tx.send((
                PacketHeader {
                    cmd: cmd.to_string(),
                    payload,
                },
                Vec::new(),
            ))
            .await
            .map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub async fn submit_work(&self, folder_name: &str) -> Result<usize, String> {
        let tx = self
            .outgoing_tx
            .read()
            .await
            .clone()
            .ok_or_else(|| "Chưa kết nối tới Máy Giáo Viên!".to_string())?;

        let folder = folder_name.to_string();
        let src = desktop_dir().join(&folder);
        let _ = fs::create_dir_all(&src);

        let src_clone = src.clone();
        let (zip_bytes, file_count) = tokio::task::spawn_blocking(move || {
            let mut count = 0usize;
            for entry in walkdir::WalkDir::new(&src_clone).into_iter().filter_map(|e| e.ok()) {
                if entry.path().is_file() {
                    count += 1;
                }
            }
            let bytes = zip_folder_to_bytes(&src_clone)?;
            Ok::<(Vec<u8>, usize), String>((bytes, count))
        })
        .await
        .map_err(|e| e.to_string())??;

        tx.send((
            PacketHeader {
                cmd: "work_zip".to_string(),
                payload: serde_json::json!({ "folder": folder }),
            },
            zip_bytes,
        ))
        .await
        .map_err(|e| format!("Không gửi được bài tập tới Máy Giáo Viên: {e}"))?;

        Ok(file_count)
    }
}
