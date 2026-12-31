// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Persistent AppData Configuration (survives upgrades)
// Author: thanhpv

use crate::protocol::DEFAULT_TCP_PORT;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub teacher_name: String,
    pub port: u16,
    pub passphrase: String,
    pub broadcast_fps: u64,
    pub broadcast_width: u32,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            teacher_name: "Phòng Tin Học 01".to_string(),
            port: DEFAULT_TCP_PORT,
            passphrase: "LopHocTin@2026".to_string(),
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
