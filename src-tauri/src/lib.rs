// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

mod ai;
mod config;
mod control;
mod discovery;
mod files;
mod license;
mod office;
mod protocol;
mod screen;
mod server;
mod student_agent;

use base64::{engine::general_purpose::STANDARD as B64, Engine};
use config::{load_app_config, save_app_config, AppConfig};
use files::desktop_dir;
use license::{activate_license_key, check_license_status, LicenseStatus};
use office::{export_docx, export_pptx, DocParagraph, SlideData};
use protocol::DEFAULT_TCP_PORT;
use serde::Serialize;
use server::{
    load_known_machines, remove_known_machine, upsert_known_machine, KnownMachine, StudentInfo,
    TeacherServer,
};
use sha2::{Digest, Sha256};
use std::fs;
use std::path::Path;
use std::process::Command;
use student_agent::StudentAgent;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, State, WindowEvent,
};

pub struct AppState {
    pub teacher: TeacherServer,
    pub student: StudentAgent,
}

#[derive(Serialize)]
pub struct SystemInfo {
    pub app_name: String,
    pub version: String,
    pub author: String,
    pub local_ip: String,
    pub hostname: String,
    pub default_port: u16,
    pub server_running: bool,
    pub broadcasting: bool,
}

#[tauri::command]
fn get_system_info(state: State<'_, AppState>) -> SystemInfo {
    let local_ip = local_ip_address::local_ip()
        .map(|ip| ip.to_string())
        .unwrap_or_else(|_| "127.0.0.1".to_string());
    let hostname = std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .unwrap_or_else(|_| "MayGiaoVien".to_string());

    SystemInfo {
        app_name: "Lớp Học Tin".to_string(),
        version: "3.0.4".to_string(),
        author: "Phạm Văn Thành (thanhpv)".to_string(),
        local_ip,
        hostname,
        default_port: DEFAULT_TCP_PORT,
        server_running: state.teacher.is_running(),
        broadcasting: state.teacher.is_broadcasting(),
    }
}

#[tauri::command]
async fn start_teacher_server(
    app: AppHandle,
    state: State<'_, AppState>,
    port: Option<u16>,
    passphrase: String,
    admin_password: Option<String>,
    teacher_name: String,
) -> Result<(), String> {
    let admin_pwd = admin_password.unwrap_or_else(|| passphrase.clone());
    state
        .teacher
        .start(
            app,
            port.unwrap_or(DEFAULT_TCP_PORT),
            passphrase,
            admin_pwd,
            teacher_name,
        )
        .await
}

#[tauri::command]
fn hide_to_tray(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.hide();
    }
}

#[tauri::command]
fn show_from_tray(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

#[tauri::command]
async fn stop_teacher_server(state: State<'_, AppState>) -> Result<(), String> {
    state.teacher.stop().await;
    Ok(())
}

#[tauri::command]
async fn get_students(state: State<'_, AppState>) -> Result<Vec<StudentInfo>, String> {
    Ok(state.teacher.list_students().await)
}

#[tauri::command]
async fn send_classroom_command(
    state: State<'_, AppState>,
    ids: Vec<String>,
    cmd: String,
    payload: serde_json::Value,
) -> Result<usize, String> {
    Ok(state
        .teacher
        .send_command(&ids, &cmd, payload, Vec::new())
        .await)
}

#[tauri::command]
async fn toggle_broadcast(
    state: State<'_, AppState>,
    ids: Vec<String>,
    enable: bool,
    fps: Option<u64>,
    width: Option<u32>,
) -> Result<bool, String> {
    state
        .teacher
        .set_broadcast(ids, enable, fps.unwrap_or(15), width.unwrap_or(1280))
        .await;
    Ok(state.teacher.is_broadcasting())
}

#[tauri::command]
async fn distribute_file(
    state: State<'_, AppState>,
    ids: Vec<String>,
    file_path: String,
) -> Result<usize, String> {
    let path = Path::new(&file_path);
    let file_name = path
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| "Tên tệp không hợp lệ".to_string())?
        .to_string();
    let bytes = fs::read(path).map_err(|e| format!("Không đọc được tệp: {e}"))?;
    Ok(state
        .teacher
        .send_command(
            &ids,
            "send_file",
            serde_json::json!({ "name": file_name }),
            bytes,
        )
        .await)
}

#[tauri::command]
async fn create_student_folders(
    state: State<'_, AppState>,
    ids: Vec<String>,
) -> Result<usize, String> {
    Ok(state
        .teacher
        .send_command(
            &ids,
            "create_folders",
            serde_json::json!({ "folders": ["Tài liệu học", "Bài tập HS làm"] }),
            Vec::new(),
        )
        .await)
}

#[tauri::command]
async fn collect_work(
    state: State<'_, AppState>,
    ids: Vec<String>,
    folder_name: String,
    class_label: Option<String>,
) -> Result<usize, String> {
    let clean_cls = class_label
        .unwrap_or_default()
        .chars()
        .map(|c| match c {
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => '_',
            _ => c,
        })
        .collect::<String>()
        .trim()
        .to_string();

    state.teacher.set_active_class_folder(clean_cls.clone()).await;

    let teacher_dest = if clean_cls.is_empty() {
        files::desktop_dir().join("Bài tập HS làm")
    } else {
        files::desktop_dir().join("Bài tập HS làm").join(&clean_cls)
    };
    let _ = fs::create_dir_all(&teacher_dest);
    Ok(state
        .teacher
        .send_command(
            &ids,
            "collect_work",
            serde_json::json!({ "folder": folder_name }),
            Vec::new(),
        )
        .await)
}

#[tauri::command]
fn open_student_folder(folder_name: String) -> Result<String, String> {
    let safe = folder_name.trim();
    if safe.is_empty() || safe.contains("..") || safe.contains('\\') || safe.contains('/') {
        return Err("Tên thư mục không hợp lệ".to_string());
    }
    let dest = files::desktop_dir().join(safe);
    fs::create_dir_all(&dest).map_err(|e| format!("Không thể tạo thư mục: {e}"))?;
    let path_str = dest.to_string_lossy().to_string();
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("explorer")
            .arg(&path_str)
            .spawn();
    }
    Ok(path_str)
}

#[tauri::command]
async fn student_submit_work(
    state: State<'_, AppState>,
    folder_name: String,
) -> Result<usize, String> {
    let folder = if folder_name.trim().is_empty() {
        "Bài tập HS làm".to_string()
    } else {
        folder_name.trim().to_string()
    };
    state.student.submit_work(&folder).await
}

#[tauri::command]
fn open_external_url(target: String) -> Result<(), String> {
    control::open_target(&target)
}

#[tauri::command]
fn open_teacher_collect_folder() -> Result<String, String> {
    let dest = files::desktop_dir().join("Bài tập HS làm");
    fs::create_dir_all(&dest).map_err(|e| format!("Không thể tạo thư mục: {e}"))?;
    let path_str = dest.to_string_lossy().to_string();
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("explorer")
            .arg(&path_str)
            .spawn();
    }
    Ok(path_str)
}

#[tauri::command]
fn get_license_status() -> LicenseStatus {
    check_license_status()
}

#[tauri::command]
async fn activate_license(
    state: State<'_, AppState>,
    key: String,
) -> Result<LicenseStatus, String> {
    let status = activate_license_key(&key)?;
    // Immediately sync activation to all connected Student PCs
    if let Some(teacher_key) = license::get_teacher_shareable_key() {
        let all_ids: Vec<String> = state
            .teacher
            .list_students()
            .await
            .into_iter()
            .filter(|s| s.online)
            .map(|s| s.id)
            .collect();
        if !all_ids.is_empty() {
            let _ = state
                .teacher
                .send_command(
                    &all_ids,
                    "license_sync",
                    serde_json::json!({ "key": teacher_key }),
                    Vec::new(),
                )
                .await;
        }
    }
    Ok(status)
}

#[tauri::command]
async fn sync_license_to_students(
    state: State<'_, AppState>,
    ids: Vec<String>,
) -> Result<usize, String> {
    let Some(teacher_key) = license::get_teacher_shareable_key() else {
        return Err(
            "Máy Giáo Viên chưa kích hoạt bản quyền! Hãy kích hoạt Máy Giáo Viên trước khi đồng bộ sang máy học sinh."
                .to_string(),
        );
    };
    Ok(state
        .teacher
        .send_command(
            &ids,
            "license_sync",
            serde_json::json!({ "key": teacher_key }),
            Vec::new(),
        )
        .await)
}

#[tauri::command]
fn save_app_data(name: String, content: String) -> Result<(), String> {
    let safe = name.trim();
    if safe.is_empty()
        || !safe
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    {
        return Err("Tên kho dữ liệu không hợp lệ".to_string());
    }
    let base = std::env::var("APPDATA")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|_| std::env::temp_dir());
    let dir = base.join("vn.thanhpv.lophoc-tin").join("data");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let tmp = dir.join(format!("{safe}.json.tmp"));
    let final_path = dir.join(format!("{safe}.json"));
    fs::write(&tmp, content.as_bytes()).map_err(|e| e.to_string())?;
    let _ = fs::rename(&tmp, &final_path).or_else(|_| {
        fs::write(&final_path, content.as_bytes())
    });
    Ok(())
}

#[tauri::command]
fn load_app_data(name: String) -> Result<Option<String>, String> {
    let safe = name.trim();
    if safe.is_empty()
        || !safe
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    {
        return Ok(None);
    }
    let base = std::env::var("APPDATA")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|_| std::env::temp_dir());
    let path = base
        .join("vn.thanhpv.lophoc-tin")
        .join("data")
        .join(format!("{safe}.json"));
    if !path.exists() {
        return Ok(None);
    }
    fs::read_to_string(&path).map(Some).map_err(|e| e.to_string())
}

#[tauri::command]
async fn toggle_student_showcase(
    app: AppHandle,
    state: State<'_, AppState>,
    source_id: Option<String>,
) -> Result<bool, String> {
    let current = state.teacher.get_showcase_source().await;
    match source_id {
        Some(id) if current.as_deref() != Some(id.as_str()) => {
            state.teacher.start_student_showcase(app, id).await?;
            Ok(true)
        }
        _ => {
            state.teacher.stop_student_showcase(app).await;
            Ok(false)
        }
    }
}

#[tauri::command]
fn save_student_snapshot(
    class_label: String,
    machine_name: String,
    b64_jpeg: String,
) -> Result<String, String> {
    let bytes = B64
        .decode(b64_jpeg.trim())
        .map_err(|e| format!("Dữ liệu ảnh không hợp lệ: {e}"))?;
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
    let cls = sanitize(&class_label);
    let mach = sanitize(&machine_name);
    let dir = if cls.is_empty() {
        files::desktop_dir().join("MinhChung_LopHocTin")
    } else {
        files::desktop_dir().join("MinhChung_LopHocTin").join(&cls)
    };
    fs::create_dir_all(&dir).map_err(|e| format!("Không tạo được thư mục minh chứng: {e}"))?;
    let ts = chrono::Local::now().format("%Y%m%d_%H%M%S");
    let file_path = dir.join(format!("{}_{}.jpg", if mach.is_empty() { "HocSinh" } else { &mach }, ts));
    fs::write(&file_path, &bytes).map_err(|e| format!("Không lưu được ảnh: {e}"))?;
    Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
fn load_config() -> AppConfig {
    load_app_config()
}

#[tauri::command]
fn save_config(cfg: AppConfig) -> Result<(), String> {
    save_app_config(&cfg)
}

#[tauri::command]
async fn push_lan_update(
    state: State<'_, AppState>,
    ids: Vec<String>,
    installer_path: String,
) -> Result<usize, String> {
    let path = Path::new(&installer_path);
    let filename = path
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| "Tên tệp cập nhật không hợp lệ".to_string())?
        .to_string();
    let bytes = fs::read(path).map_err(|e| format!("Không đọc được tệp cập nhật: {e}"))?;
    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let sha256 = format!("{:x}", hasher.finalize());

    Ok(state
        .teacher
        .send_command(
            &ids,
            "lan_update",
            serde_json::json!({ "filename": filename, "sha256": sha256 }),
            bytes,
        )
        .await)
}

#[tauri::command]
fn install_local_update(installer_path: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        if installer_path.to_lowercase().ends_with(".msi") {
            Command::new("msiexec")
                .args(["/i", &installer_path, "/qb"])
                .spawn()
                .map_err(|e| format!("Không thể chạy bộ cài MSI: {e}"))?;
        } else {
            Command::new(&installer_path)
                .spawn()
                .map_err(|e| format!("Không thể chạy bộ cài EXE: {e}"))?;
        }
    }
    #[cfg(not(windows))]
    let _ = installer_path;
    Ok(())
}

#[tauri::command]
fn set_student_autostart(enable: bool) -> Result<(), String> {
    if enable {
        control::install_student_autostart()
    } else {
        control::remove_student_autostart();
        Ok(())
    }
}

#[tauri::command]
fn open_lan_firewall(port: Option<u16>) -> Result<(), String> {
    control::open_lan_firewall(port.unwrap_or(DEFAULT_TCP_PORT), protocol::DEFAULT_UDP_PORT)
}

#[tauri::command]
fn wake_machine(mac: String) -> Result<(), String> {
    control::send_wol(&mac)
}

#[tauri::command]
fn wake_machines(macs: Vec<String>) -> Result<usize, String> {
    let mut ok = 0usize;
    for mac in macs {
        if control::send_wol(&mac).is_ok() {
            ok += 1;
        }
    }
    Ok(ok)
}

#[tauri::command]
fn list_known_machines() -> Vec<KnownMachine> {
    load_known_machines()
}

#[tauri::command]
fn save_known_machine(
    machine_name: String,
    mac_address: String,
    student_name: String,
    ip: Option<String>,
) -> Result<(), String> {
    // Validate MAC format first
    let parts: Vec<&str> = mac_address
        .trim()
        .split(|c| c == ':' || c == '-' || c == ' ')
        .filter(|s| !s.is_empty())
        .collect();
    if parts.len() != 6 || parts.iter().any(|p| u8::from_str_radix(p, 16).is_err()) {
        return Err("Địa chỉ MAC không hợp lệ (định dạng chuẩn: AA:BB:CC:DD:EE:FF)".to_string());
    }
    let normalized = parts.join(":").to_uppercase();
    upsert_known_machine(KnownMachine {
        machine_name: machine_name.trim().to_string(),
        student_name: student_name.trim().to_string(),
        ip: ip.unwrap_or_default(),
        mac_address: normalized,
        last_seen: chrono::Local::now().format("%d/%m %H:%M").to_string(),
    });
    Ok(())
}

#[tauri::command]
fn delete_known_machine(machine_name: String) {
    remove_known_machine(&machine_name);
}

#[tauri::command]
async fn capture_self_preview() -> Result<String, String> {
    let jpg = tokio::task::spawn_blocking(|| screen::capture_jpeg(640, 65))
        .await
        .map_err(|e| e.to_string())??;
    Ok(B64.encode(jpg))
}

#[tauri::command]
async fn start_student_agent(
    app: AppHandle,
    state: State<'_, AppState>,
    teacher_ip: String,
    port: Option<u16>,
    passphrase: String,
    machine_name: String,
    student_name: String,
) -> Result<(), String> {
    state
        .student
        .start(
            app,
            teacher_ip,
            port.unwrap_or(DEFAULT_TCP_PORT),
            passphrase,
            machine_name,
            student_name,
        )
        .await
}

#[tauri::command]
async fn stop_student_agent(state: State<'_, AppState>) -> Result<(), String> {
    state.student.stop().await;
    Ok(())
}

#[tauri::command]
async fn ai_generate(api_key: String, model: String, prompt: String) -> Result<String, String> {
    ai::call_gemini(&api_key, &model, &prompt).await
}

#[tauri::command]
async fn ai_list_models(api_key: String) -> Result<Vec<ai::GeminiModelInfo>, String> {
    ai::list_gemini_models(&api_key).await
}

#[tauri::command]
fn export_word_docx(
    folder: String,
    filename: String,
    title: String,
    paragraphs: Vec<DocParagraph>,
) -> Result<String, String> {
    let safe_name = if filename.to_lowercase().ends_with(".docx") {
        filename
    } else {
        format!("{filename}.docx")
    };
    let out_path = desktop_dir().join(folder).join(safe_name);
    export_docx(&out_path, &title, &paragraphs)
}

#[tauri::command]
fn export_powerpoint_pptx(
    folder: String,
    filename: String,
    title: String,
    slides: Vec<SlideData>,
) -> Result<String, String> {
    let safe_name = if filename.to_lowercase().ends_with(".pptx") {
        filename
    } else {
        format!("{filename}.pptx")
    };
    let out_path = desktop_dir().join(folder).join(safe_name);
    export_pptx(&out_path, &title, &slides)
}

#[tauri::command]
async fn student_send_event(
    state: State<'_, AppState>,
    cmd: String,
    payload: serde_json::Value,
) -> Result<(), String> {
    state.student.send_event(&cmd, payload).await
}

#[tauri::command]
async fn student_raise_hand(state: State<'_, AppState>, on: bool) -> Result<(), String> {
    state.student.raise_hand(on).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            // Prevent Windows display sleep & hibernation while Lớp Học Tin is running
            control::set_keep_awake(true);

            let show_i = MenuItem::with_id(app, "show", "Mở Lớp Học Tin", true, None::<&str>)?;
            let hide_i = MenuItem::with_id(app, "hide", "Thu gọn vào khay hệ thống", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &hide_i])?;

            let mut builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("Lớp Học Tin (by thanhpv)")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.unminimize();
                            let _ = w.maximize();
                            let _ = w.set_focus();
                        }
                    }
                    "hide" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.hide();
                        }
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        if let Some(w) = tray.app_handle().get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.unminimize();
                            let _ = w.maximize();
                            let _ = w.set_focus();
                        }
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                builder = builder.icon(icon.clone());
            }
            let _ = builder.build(app)?;

            // If already configured as Student mode, ensure dual-layer auto-start is active & hide to System Tray!
            let cfg = load_app_config();
            if cfg.setup_done && cfg.role == "student" {
                let _ = control::install_student_autostart();
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.hide();
                }
            } else if let Some(w) = app.get_webview_window("main") {
                let _ = w.maximize();
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let cfg = load_app_config();
                if cfg.setup_done && cfg.role == "student" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .manage(AppState {
            teacher: TeacherServer::new(),
            student: StudentAgent::new(),
        })
        .invoke_handler(tauri::generate_handler![
            get_system_info,
            get_license_status,
            activate_license,
            sync_license_to_students,
            load_config,
            save_config,
            save_app_data,
            load_app_data,
            toggle_student_showcase,
            save_student_snapshot,
            start_teacher_server,
            stop_teacher_server,
            hide_to_tray,
            show_from_tray,
            get_students,
            send_classroom_command,
            toggle_broadcast,
            distribute_file,
            create_student_folders,
            collect_work,
            open_teacher_collect_folder,
            open_student_folder,
            student_submit_work,
            open_external_url,
            push_lan_update,
            install_local_update,
            open_lan_firewall,
            set_student_autostart,
            wake_machine,
            wake_machines,
            list_known_machines,
            save_known_machine,
            delete_known_machine,
            capture_self_preview,
            start_student_agent,
            stop_student_agent,
            student_raise_hand,
            student_send_event,
            ai_generate,
            ai_list_models,
            export_word_docx,
            export_powerpoint_pptx,
        ])
        .run(tauri::generate_context!())
        .expect("Lỗi khởi chạy ứng dụng Lớp Học Tin");
}
