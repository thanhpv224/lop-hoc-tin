// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use crate::discovery::run_teacher_beacon;
use crate::files::{desktop_dir, unzip_bytes_to_folder};
use crate::protocol::{CryptoChannel, PacketHeader};
use crate::screen::capture_jpeg;
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use chrono::Local;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnownMachine {
    pub machine_name: String,
    pub student_name: String,
    pub ip: String,
    pub mac_address: String,
    pub last_seen: String,
}

fn known_machines_path() -> PathBuf {
    let base = std::env::var("APPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|_| std::env::temp_dir());
    base.join("vn.thanhpv.lophoc-tin").join("known_machines.json")
}

pub fn load_known_machines() -> Vec<KnownMachine> {
    let path = known_machines_path();
    if let Ok(text) = fs::read_to_string(&path) {
        if let Ok(list) = serde_json::from_str::<Vec<KnownMachine>>(&text) {
            return list;
        }
    }
    Vec::new()
}

pub fn upsert_known_machine(entry: KnownMachine) {
    if entry.mac_address.trim().is_empty() {
        return;
    }
    let path = known_machines_path();
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let mut list = load_known_machines();
    if let Some(existing) = list.iter_mut().find(|m| m.machine_name == entry.machine_name) {
        *existing = entry;
    } else {
        list.push(entry);
    }
    list.sort_by(|a, b| a.machine_name.cmp(&b.machine_name));
    if let Ok(json) = serde_json::to_string_pretty(&list) {
        let _ = fs::write(&path, json);
    }
}

pub fn remove_known_machine(machine_name: &str) {
    let path = known_machines_path();
    let list: Vec<KnownMachine> = load_known_machines()
        .into_iter()
        .filter(|m| m.machine_name != machine_name)
        .collect();
    if let Ok(json) = serde_json::to_string_pretty(&list) {
        let _ = fs::write(&path, json);
    }
}
use std::time::Duration;
use tauri::{AppHandle, Emitter};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::{mpsc, RwLock};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StudentInfo {
    pub id: String,
    pub machine_name: String,
    pub student_name: String,
    pub ip: String,
    pub mac_address: String,
    pub online: bool,
    pub locked: bool,
    pub input_locked: bool,
    pub internet_blocked: bool,
    pub muted: bool,
    pub hand_raised: bool,
    pub broadcasting: bool,
    pub active_app: String,
    pub thumbnail_b64: Option<String>,
    pub last_seen: String,
}

#[derive(Debug, Clone)]
pub struct OutgoingMsg {
    pub header: PacketHeader,
    pub binary: Arc<Vec<u8>>,
}

struct ConnectedClient {
    info: StudentInfo,
    tx: mpsc::Sender<OutgoingMsg>,
}

pub struct TeacherServer {
    clients: Arc<RwLock<HashMap<String, ConnectedClient>>>,
    running: Arc<AtomicBool>,
    broadcasting: Arc<AtomicBool>,
    admin_password: Arc<RwLock<String>>,
    active_class_folder: Arc<RwLock<String>>,
    showcase_source_id: Arc<RwLock<Option<String>>>,
}

impl TeacherServer {
    pub fn new() -> Self {
        Self {
            clients: Arc::new(RwLock::new(HashMap::new())),
            running: Arc::new(AtomicBool::new(false)),
            broadcasting: Arc::new(AtomicBool::new(false)),
            admin_password: Arc::new(RwLock::new("LopHocTin@2026".to_string())),
            active_class_folder: Arc::new(RwLock::new(String::new())),
            showcase_source_id: Arc::new(RwLock::new(None)),
        }
    }

    pub async fn set_active_class_folder(&self, label: String) {
        *self.active_class_folder.write().await = label;
    }

    pub async fn get_showcase_source(&self) -> Option<String> {
        self.showcase_source_id.read().await.clone()
    }

    /// Broadcasts 1 chosen Student PC's live HD screen to ALL other Student PCs (Student Showcase).
    pub async fn start_student_showcase(&self, app: AppHandle, source_id: String) -> Result<(), String> {
        // Stop Teacher screen broadcast if running
        self.broadcasting.store(false, Ordering::SeqCst);

        // Stop previous showcase source if any
        if let Some(prev) = self.showcase_source_id.write().await.replace(source_id.clone()) {
            if prev != source_id {
                let _ = self
                    .send_command(&[prev], "watch_hd", serde_json::json!({ "on": false }), Vec::new())
                    .await;
            }
        }

        // Start fast HD stream from source student
        let _ = self
            .send_command(
                &[source_id.clone()],
                "watch_hd",
                serde_json::json!({ "on": true, "fast": true }),
                Vec::new(),
            )
            .await;

        {
            let mut map = self.clients.write().await;
            for (id, c) in map.iter_mut() {
                c.info.broadcasting = id != &source_id;
            }
        }
        let _ = app.emit("students-changed", ());
        Ok(())
    }

    pub async fn stop_student_showcase(&self, app: AppHandle) {
        let prev = self.showcase_source_id.write().await.take();
        if let Some(src_id) = prev {
            let _ = self
                .send_command(&[src_id], "watch_hd", serde_json::json!({ "on": false }), Vec::new())
                .await;
        }
        let targets: Vec<mpsc::Sender<OutgoingMsg>> = {
            let mut map = self.clients.write().await;
            map.values_mut()
                .map(|c| {
                    c.info.broadcasting = false;
                    c.tx.clone()
                })
                .collect()
        };
        let stop_msg = OutgoingMsg {
            header: PacketHeader {
                cmd: "broadcast_stop".to_string(),
                payload: serde_json::json!({}),
            },
            binary: Arc::new(Vec::new()),
        };
        for tx in targets {
            let _ = tx.send(stop_msg.clone()).await;
        }
        let _ = app.emit("students-changed", ());
    }

    pub async fn set_admin_password(&self, pwd: String) {
        *self.admin_password.write().await = pwd;
    }

    pub fn is_running(&self) -> bool {
        self.running.load(Ordering::Relaxed)
    }

    pub fn is_broadcasting(&self) -> bool {
        self.broadcasting.load(Ordering::Relaxed)
    }

    pub async fn start(
        &self,
        app: AppHandle,
        port: u16,
        passphrase: String,
        admin_password: String,
        teacher_name: String,
    ) -> Result<(), String> {
        *self.admin_password.write().await = admin_password;
        if self.running.swap(true, Ordering::SeqCst) {
            return Ok(());
        }

        let listener = TcpListener::bind(("0.0.0.0", port))
            .await
            .map_err(|e| {
                self.running.store(false, Ordering::SeqCst);
                format!("Cổng {port} đang bận hoặc không thể mở: {e}")
            })?;

        let crypto = CryptoChannel::from_passphrase(&passphrase);
        let clients = self.clients.clone();
        let running = self.running.clone();
        let admin_pwd = self.admin_password.clone();
        let active_cls = self.active_class_folder.clone();
        let showcase_src = self.showcase_source_id.clone();

        // Start single-socket UDP discovery beacon
        let beacon_running = running.clone();
        tokio::spawn(async move {
            run_teacher_beacon(teacher_name, port, beacon_running).await;
        });

        // Main async TCP accept loop
        tokio::spawn(async move {
            while running.load(Ordering::Relaxed) {
                match tokio::time::timeout(Duration::from_millis(500), listener.accept()).await {
                    Ok(Ok((stream, addr))) => {
                        let _ = stream.set_nodelay(true);
                        let c_clients = clients.clone();
                        let c_crypto = crypto.clone();
                        let c_app = app.clone();
                        let c_admin_pwd = admin_pwd.clone();
                        let c_active_cls = active_cls.clone();
                        let c_showcase = showcase_src.clone();
                        let ip = addr.ip().to_string();
                        tokio::spawn(async move {
                            handle_student_conn(
                                stream,
                                ip,
                                c_crypto,
                                c_clients,
                                c_admin_pwd,
                                c_active_cls,
                                c_showcase,
                                c_app,
                            )
                            .await;
                        });
                    }
                    Ok(Err(_)) => break,
                    Err(_) => continue,
                }
            }
        });

        Ok(())
    }

    pub async fn stop(&self) {
        self.broadcasting.store(false, Ordering::SeqCst);
        self.running.store(false, Ordering::SeqCst);
        self.clients.write().await.clear();
    }

    pub async fn list_students(&self) -> Vec<StudentInfo> {
        let map = self.clients.read().await;
        let mut list: Vec<StudentInfo> = map.values().map(|c| c.info.clone()).collect();
        list.sort_by(|a, b| a.machine_name.cmp(&b.machine_name));
        list
    }

    pub async fn send_command(
        &self,
        ids: &[String],
        cmd: &str,
        payload: serde_json::Value,
        binary: Vec<u8>,
    ) -> usize {
        let bin = Arc::new(binary);
        let mut map = self.clients.write().await;
        let mut sent = 0usize;

        for (id, client) in map.iter_mut() {
            if !ids.is_empty() && !ids.contains(id) {
                continue;
            }
            match cmd {
                "lock" => {
                    client.info.locked = payload.get("on").and_then(|v| v.as_bool()).unwrap_or(true);
                }
                "input_lock" => {
                    client.info.input_locked =
                        payload.get("on").and_then(|v| v.as_bool()).unwrap_or(true);
                }
                "internet" => {
                    client.info.internet_blocked =
                        payload.get("block").and_then(|v| v.as_bool()).unwrap_or(true);
                }
                "mute" => {
                    client.info.muted = payload.get("on").and_then(|v| v.as_bool()).unwrap_or(true);
                }
                "clear_hand" => {
                    client.info.hand_raised = false;
                }
                _ => {}
            }
            let msg = OutgoingMsg {
                header: PacketHeader {
                    cmd: cmd.to_string(),
                    payload: payload.clone(),
                },
                binary: bin.clone(),
            };
            // Control commands use reliable send (with short timeout) so they are never dropped
            let tx = client.tx.clone();
            if tokio::time::timeout(Duration::from_millis(500), tx.send(msg))
                .await
                .is_ok_and(|r| r.is_ok())
            {
                sent += 1;
            }
        }
        sent
    }

    /// Starts or stops Teacher screen broadcast.
    /// Encodes each frame ONCE and shares via Arc<Vec<u8>> across all selected student channels!
    pub async fn set_broadcast(&self, ids: Vec<String>, enable: bool, fps: u64, width: u32) {
        if !enable {
            self.broadcasting.store(false, Ordering::SeqCst);
            // Always notify ALL connected clients to exit broadcast reliably
            let _ = self
                .send_command(&[], "broadcast_stop", serde_json::json!({}), Vec::new())
                .await;
            let mut map = self.clients.write().await;
            for c in map.values_mut() {
                c.info.broadcasting = false;
            }
            return;
        }

        if self.broadcasting.swap(true, Ordering::SeqCst) {
            return;
        }

        let clients = self.clients.clone();
        let broadcasting = self.broadcasting.clone();
        let frame_interval = Duration::from_millis((1000 / fps.max(1).min(30)) as u64);

        tokio::spawn(async move {
            {
                let mut map = clients.write().await;
                for (id, c) in map.iter_mut() {
                    if ids.is_empty() || ids.contains(id) {
                        c.info.broadcasting = true;
                    }
                }
            }

            while broadcasting.load(Ordering::SeqCst) {
                let start = tokio::time::Instant::now();
                let encoded = tokio::task::spawn_blocking(move || capture_jpeg(width, 65)).await;

                // Re-check AFTER blocking capture so no stray frame is sent after broadcast_stop!
                if !broadcasting.load(Ordering::SeqCst) {
                    break;
                }

                if let Ok(Ok(jpeg_bytes)) = encoded {
                    let shared = Arc::new(jpeg_bytes);
                    let map = clients.read().await;
                    for (id, client) in map.iter() {
                        if !ids.is_empty() && !ids.contains(id) {
                            continue;
                        }
                        let msg = OutgoingMsg {
                            header: PacketHeader {
                                cmd: "broadcast_frame".to_string(),
                                payload: serde_json::json!({ "w": width }),
                            },
                            binary: shared.clone(),
                        };
                        // Non-blocking try_send for video frames only
                        let _ = client.tx.try_send(msg);
                    }
                }

                let elapsed = start.elapsed();
                if elapsed < frame_interval {
                    tokio::time::sleep(frame_interval - elapsed).await;
                }
            }

            // Guaranteed final broadcast_stop after loop exits so no student is ever stuck
            let senders: Vec<mpsc::Sender<OutgoingMsg>> = {
                let mut map = clients.write().await;
                for c in map.values_mut() {
                    c.info.broadcasting = false;
                }
                map.values().map(|c| c.tx.clone()).collect()
            };
            let stop_msg = OutgoingMsg {
                header: PacketHeader {
                    cmd: "broadcast_stop".to_string(),
                    payload: serde_json::json!({}),
                },
                binary: Arc::new(Vec::new()),
            };
            for tx in senders {
                let _ = tokio::time::timeout(Duration::from_millis(500), tx.send(stop_msg.clone()))
                    .await;
            }
        });
    }
}

async fn handle_student_conn(
    stream: TcpStream,
    ip: String,
    crypto: CryptoChannel,
    clients: Arc<RwLock<HashMap<String, ConnectedClient>>>,
    admin_password: Arc<RwLock<String>>,
    active_class_folder: Arc<RwLock<String>>,
    showcase_source_id: Arc<RwLock<Option<String>>>,
    app: AppHandle,
) {
    let (mut reader, mut writer) = stream.into_split();

    // Expect hello packet first
    let Ok(hello) = crypto.read_packet(&mut reader).await else {
        return;
    };
    if hello.header.cmd != "hello" {
        return;
    }

    let machine_name = hello
        .header
        .payload
        .get("machine_name")
        .and_then(|v| v.as_str())
        .unwrap_or("May-HS")
        .to_string();
    let student_name = hello
        .header
        .payload
        .get("student_name")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let mac_address = hello
        .header
        .payload
        .get("mac_address")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let client_id = format!("{machine_name}@{ip}");
    let now_str = Local::now().format("%d/%m %H:%M").to_string();

    if !mac_address.is_empty() {
        upsert_known_machine(KnownMachine {
            machine_name: machine_name.clone(),
            student_name: student_name.clone(),
            ip: ip.clone(),
            mac_address: mac_address.clone(),
            last_seen: now_str,
        });
    }

    let (tx, mut rx) = mpsc::channel::<OutgoingMsg>(16);

    let info = StudentInfo {
        id: client_id.clone(),
        machine_name: machine_name.clone(),
        student_name,
        ip: ip.clone(),
        mac_address,
        online: true,
        locked: false,
        input_locked: false,
        internet_blocked: false,
        muted: false,
        hand_raised: false,
        broadcasting: false,
        active_app: String::new(),
        thumbnail_b64: None,
        last_seen: Local::now().format("%H:%M:%S").to_string(),
    };

    clients
        .write()
        .await
        .insert(client_id.clone(), ConnectedClient { info, tx: tx.clone() });
    let _ = app.emit("students-changed", ());

    // Auto-sync Teacher's valid license key to Student PC immediately on connect
    if let Some(teacher_key) = crate::license::get_teacher_shareable_key() {
        let _ = tx
            .send(OutgoingMsg {
                header: PacketHeader {
                    cmd: "license_sync".to_string(),
                    payload: serde_json::json!({ "key": teacher_key }),
                },
                binary: Arc::new(Vec::new()),
            })
            .await;
    }

    // Dedicated writer task per client
    let w_crypto = crypto.clone();
    let writer_task = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if w_crypto
                .write_packet(&mut writer, &msg.header, &msg.binary)
                .await
                .is_err()
            {
                break;
            }
        }
    });

    // Reader loop
    while let Ok(pkt) = crypto.read_packet(&mut reader).await {
        let now = Local::now().format("%H:%M:%S").to_string();
        match pkt.header.cmd.as_str() {
            "thumb" => {
                let b64 = B64.encode(&pkt.binary);
                let active_app = pkt
                    .header
                    .payload
                    .get("active_app")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                if let Some(c) = clients.write().await.get_mut(&client_id) {
                    c.info.thumbnail_b64 = Some(b64);
                    c.info.active_app = active_app;
                    c.info.last_seen = now;
                }
                let _ = app.emit("students-changed", ());
            }
            "hd_frame" => {
                let b64 = B64.encode(&pkt.binary);
                let _ = app.emit(
                    "student-hd-frame",
                    serde_json::json!({ "id": client_id, "b64": b64 }),
                );
                // If this student is the active Student Showcase source, relay frame to all other students
                let is_showcase = showcase_source_id
                    .read()
                    .await
                    .as_deref()
                    .map(|s| s == client_id)
                    .unwrap_or(false);
                if is_showcase {
                    let frame_arc = Arc::new(pkt.binary);
                    let others: Vec<mpsc::Sender<OutgoingMsg>> = clients
                        .read()
                        .await
                        .iter()
                        .filter(|(id, _)| *id != &client_id)
                        .map(|(_, c)| c.tx.clone())
                        .collect();
                    let msg = OutgoingMsg {
                        header: PacketHeader {
                            cmd: "broadcast_frame".to_string(),
                            payload: serde_json::json!({ "from_student": machine_name }),
                        },
                        binary: frame_arc,
                    };
                    for tx in others {
                        let _ = tx.try_send(msg.clone());
                    }
                }
            }
            "verify_admin_pwd" => {
                let candidate = pkt
                    .header
                    .payload
                    .get("password")
                    .and_then(|v| v.as_str())
                    .unwrap_or("");
                let action = pkt
                    .header
                    .payload
                    .get("action")
                    .and_then(|v| v.as_str())
                    .unwrap_or("teacher")
                    .to_string();
                let expected = admin_password.read().await.clone();
                let ok = !expected.is_empty() && candidate == expected;
                if let Some(c) = clients.read().await.get(&client_id) {
                    let _ = c
                        .tx
                        .send(OutgoingMsg {
                            header: PacketHeader {
                                cmd: "verify_admin_result".to_string(),
                                payload: serde_json::json!({ "ok": ok, "action": action }),
                            },
                            binary: Arc::new(Vec::new()),
                        })
                        .await;
                }
            }
            "raise_hand" => {
                let raised = pkt
                    .header
                    .payload
                    .get("on")
                    .and_then(|v| v.as_bool())
                    .unwrap_or(true);
                if let Some(c) = clients.write().await.get_mut(&client_id) {
                    c.info.hand_raised = raised;
                    c.info.last_seen = now;
                }
                let _ = app.emit("students-changed", ());
            }
            "folders_created" => {
                let folders: Vec<String> = pkt
                    .header
                    .payload
                    .get("folders")
                    .and_then(|v| v.as_array())
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|x| x.as_str().map(|s| s.to_string()))
                            .collect()
                    })
                    .unwrap_or_default();
                let _ = app.emit(
                    "student-folders-created",
                    serde_json::json!({
                        "machine_name": machine_name,
                        "folders": folders,
                    }),
                );
            }
            "license_sync_ok" => {
                let licensee = pkt
                    .header
                    .payload
                    .get("licensee")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Theo Máy Giáo Viên")
                    .to_string();
                let _ = app.emit(
                    "student-license-synced",
                    serde_json::json!({
                        "machine_name": machine_name,
                        "licensee": licensee,
                    }),
                );
            }
            "student_chat" => {
                let text = pkt
                    .header
                    .payload
                    .get("text")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                let student_name = clients
                    .read()
                    .await
                    .get(&client_id)
                    .map(|c| c.info.student_name.clone())
                    .unwrap_or_default();
                if !text.trim().is_empty() {
                    let _ = app.emit(
                        "student-chat-received",
                        serde_json::json!({
                            "client_id": client_id,
                            "machine_name": machine_name,
                            "student_name": student_name,
                            "text": text,
                            "time": now,
                        }),
                    );
                }
            }
            "student_issue" => {
                let category = pkt
                    .header
                    .payload
                    .get("category")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Sự cố khác")
                    .to_string();
                let detail = pkt
                    .header
                    .payload
                    .get("detail")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                let student_name = clients
                    .read()
                    .await
                    .get(&client_id)
                    .map(|c| c.info.student_name.clone())
                    .unwrap_or_default();
                let _ = app.emit(
                    "student-issue-reported",
                    serde_json::json!({
                        "client_id": client_id,
                        "machine_name": machine_name,
                        "student_name": student_name,
                        "category": category,
                        "detail": detail,
                        "time": now,
                    }),
                );
            }
            "student_checkin" => {
                let typed_name = pkt
                    .header
                    .payload
                    .get("student_name")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_string();
                let note = pkt
                    .header
                    .payload
                    .get("note")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_string();
                if !typed_name.is_empty() {
                    if let Some(c) = clients.write().await.get_mut(&client_id) {
                        c.info.student_name = typed_name.clone();
                        c.info.last_seen = now.clone();
                    }
                    let _ = app.emit("students-changed", ());
                }
                let final_name = if !typed_name.is_empty() {
                    typed_name
                } else {
                    clients
                        .read()
                        .await
                        .get(&client_id)
                        .map(|c| c.info.student_name.clone())
                        .unwrap_or_default()
                };
                let _ = app.emit(
                    "student-checked-in",
                    serde_json::json!({
                        "client_id": client_id,
                        "machine_name": machine_name,
                        "student_name": final_name,
                        "note": note,
                        "time": now,
                    }),
                );
            }
            "process_list" => {
                let processes = pkt
                    .header
                    .payload
                    .get("processes")
                    .cloned()
                    .unwrap_or_else(|| serde_json::json!([]));
                let _ = app.emit(
                    "student-process-list",
                    serde_json::json!({
                        "client_id": client_id,
                        "machine_name": machine_name,
                        "processes": processes,
                    }),
                );
            }
            "work_zip" => {
                let student_name = clients
                    .read()
                    .await
                    .get(&client_id)
                    .map(|c| c.info.student_name.trim().to_string())
                    .unwrap_or_default();

                let sanitize = |s: &str| -> String {
                    s.chars()
                        .map(|c| match c {
                            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => '_',
                            _ => c,
                        })
                        .collect::<String>()
                        .trim()
                        .to_string()
                };

                let cls_folder = sanitize(&active_class_folder.read().await);
                let root_dest = if cls_folder.is_empty() {
                    desktop_dir().join("Bài tập HS làm")
                } else {
                    desktop_dir().join("Bài tập HS làm").join(&cls_folder)
                };
                let _ = std::fs::create_dir_all(&root_dest);

                let sub_name = if student_name.is_empty() {
                    sanitize(&machine_name)
                } else {
                    sanitize(&format!("{machine_name} - {student_name}"))
                };
                let dest = root_dest.join(if sub_name.is_empty() {
                    "HocSinh".to_string()
                } else {
                    sub_name
                });
                let count = unzip_bytes_to_folder(&pkt.binary, &dest).unwrap_or(0);
                let _ = app.emit(
                    "work-collected",
                    serde_json::json!({
                        "machine_name": machine_name,
                        "student_name": student_name,
                        "files": count,
                        "dest": dest.to_string_lossy()
                    }),
                );
            }
            "exam_submit" => {
                let mut payload = pkt.header.payload.clone();
                if let Some(obj) = payload.as_object_mut() {
                    obj.insert("machine_name".to_string(), serde_json::json!(machine_name));
                    obj.insert("client_id".to_string(), serde_json::json!(client_id));
                    obj.insert("time".to_string(), serde_json::json!(now));
                }
                let _ = app.emit("exam-submitted", payload);
            }
            "game_answer" => {
                let mut payload = pkt.header.payload.clone();
                if let Some(obj) = payload.as_object_mut() {
                    obj.insert("machine_name".to_string(), serde_json::json!(machine_name));
                    obj.insert("client_id".to_string(), serde_json::json!(client_id));
                    obj.insert("time".to_string(), serde_json::json!(now));
                }
                let _ = app.emit("game-answer", payload);
            }
            "update_status" => {
                let mut payload = pkt.header.payload.clone();
                if let Some(obj) = payload.as_object_mut() {
                    obj.insert("machine_name".to_string(), serde_json::json!(machine_name));
                    obj.insert("time".to_string(), serde_json::json!(now));
                }
                let _ = app.emit("student-update-status", payload);
            }
            "ping" => {
                if let Some(c) = clients.write().await.get_mut(&client_id) {
                    c.info.last_seen = now;
                }
            }
            _ => {}
        }
    }

    writer_task.abort();
    let removed = clients.write().await.remove(&client_id);
    if let Some(c) = removed {
        let now = Local::now().format("%H:%M:%S").to_string();
        let _ = app.emit(
            "student-disconnected",
            serde_json::json!({
                "machine_name": c.info.machine_name,
                "student_name": c.info.student_name,
                "ip": c.info.ip,
                "time": now
            }),
        );
    }
    let _ = app.emit("students-changed", ());
}
