// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Persistent AppData Configuration (survives upgrades)
// Author: thanhpv

use crate::protocol::DEFAULT_TCP_PORT;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

fn default_role() -> String {
    "teacher".to_string()
}

fn default_machine_name() -> String {
    std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .unwrap_or_else(|_| "MAY-01".to_string())
}

fn default_admin_password() -> String {
    "LopHocTin@2026".to_string()
}

fn default_ai_model() -> String {
    "gemini-2.5-flash".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    #[serde(default)]
    pub setup_done: bool,
    #[serde(default = "default_role")]
    pub role: String,
    pub teacher_name: String,
    pub port: u16,
    pub passphrase: String,
    #[serde(default = "default_admin_password")]
    pub admin_password: String,
    #[serde(default = "default_machine_name")]
    pub machine_name: String,
    #[serde(default)]
    pub student_name: String,
    #[serde(default)]
    pub teacher_ip: String,
    #[serde(default)]
    pub ai_api_key: String,
    #[serde(default = "default_ai_model")]
    pub ai_model: String,
    pub broadcast_fps: u64,
    pub broadcast_width: u32,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            setup_done: false,
            role: default_role(),
            teacher_name: "Phòng Tin Học 01".to_string(),
            port: DEFAULT_TCP_PORT,
            passphrase: "LopHocTin@2026".to_string(),
            admin_password: default_admin_password(),
            machine_name: default_machine_name(),
            student_name: String::new(),
            teacher_ip: String::new(),
            ai_api_key: String::new(),
            ai_model: default_ai_model(),
            broadcast_fps: 15,
            broadcast_width: 1280,
        }
    }
}

pub fn config_path() -> PathBuf {
    let base = std::env::var("APPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|_| std::env::temp_dir());
    base.join("vn.thanhpv.lophoc-tin").join("config.json")
}

pub fn load_app_config() -> AppConfig {
    let path = config_path();
    if let Ok(text) = fs::read_to_string(&path) {
        if let Ok(cfg) = serde_json::from_str::<AppConfig>(&text) {
            return cfg;
        }
    }
    AppConfig::default()
}

pub fn save_app_config(cfg: &AppConfig) -> Result<(), String> {
    let path = config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(cfg).map_err(|e| e.to_string())?;
    fs::write(&path, json).map_err(|e| format!("Không thể lưu cấu hình: {e}"))
}
