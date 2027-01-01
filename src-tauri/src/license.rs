// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Ed25519 Offline Licensing & 7-Day Trial Engine
// Author: Phạm Văn Thành (thanhpv) — Zalo: 0962999920 — Cty CP Mía Đường Lam Sơn

use base64::{engine::general_purpose::URL_SAFE_NO_PAD as B64URL, Engine};
use chrono::{Local, NaiveDate};
use ed25519_dalek::{Signature, Verifier, VerifyingKey};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs;
use std::path::PathBuf;
use std::process::Command;

/// Trial duration for newly installed machines without an activation key.
pub const TRIAL_DAYS: i64 = 7;

/// Author's Ed25519 Public Key (32 bytes hex) — SAFE to embed in public software.
/// Only the author's private key (kept strictly offline in the Keygen tool) can sign valid keys.
pub const LICENSE_PUBKEY_HEX: &str =
    "afcaeae5a40a29c9d374a643a4af69b344a7f17ec3a6fd6303abf4d944bf58d2";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LicenseStatus {
    pub machine_code: String,
    /// "active" | "trial" | "expired"
    pub state: String,
    /// Remaining days (for trial or timed license; None for lifetime)
    pub days_left: Option<i64>,
    pub kind: String,
    pub licensee: String,
    pub expiry: Option<String>,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct LicensePayload {
    /// Machine code (normalized without dashes)
    mc: String,
    /// "lifetime" | "timed"
    kind: String,
    /// Optional recipient name / school
    #[serde(default)]
    who: String,
    /// Optional expiry date YYYY-MM-DD (for timed keys)
    #[serde(default)]
    exp: Option<String>,
    /// Issued date YYYY-MM-DD
    iss: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct StoredLicenseState {
    first_seen: String,
    last_seen: String,
    #[serde(default)]
    activated_key: Option<String>,
    /// Optional Teacher's signed key synced over LAN (valid ONLY in Student mode)
    #[serde(default)]
    teacher_synced_key: Option<String>,
    /// Integrity tag against casual editing
    tag: String,
}

fn state_path() -> PathBuf {
    let base = std::env::var("APPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|_| std::env::temp_dir());
    base.join("vn.thanhpv.lophoc-tin").join("license.dat")
}

fn compute_tag(first_seen: &str, last_seen: &str, key: &Option<String>, mc: &str) -> String {
    let mut h = Sha256::new();
    h.update(b"lht-lic-seal::thanhpv::0962999920::");
    h.update(mc.as_bytes());
    h.update(first_seen.as_bytes());
    h.update(last_seen.as_bytes());
    if let Some(k) = key {
        h.update(k.as_bytes());
    }
    format!("{:x}", h.finalize())[..24].to_string()
}

/// Derives a stable, hardware-bound Machine Code: LHT-XXXX-XXXX-XXXX
pub fn get_machine_code() -> String {
    let mut raw = String::new();

    #[cfg(windows)]
    {
        // Read Windows MachineGuid from registry (stable across reboots & app upgrades)
        if let Ok(out) = Command::new("reg")
            .args([
                "query",
                r"HKLM\SOFTWARE\Microsoft\Cryptography",
                "/v",
                "MachineGuid",
            ])
            .output()
        {
            if let Ok(s) = String::from_utf8(out.stdout) {
                raw.push_str(s.trim());
            }
        }
    }

    if let Ok(host) = std::env::var("COMPUTERNAME").or_else(|_| std::env::var("HOSTNAME")) {
        raw.push('|');
        raw.push_str(&host);
    }
    if raw.is_empty() {
        raw.push_str("FALLBACK-MACHINE-ID");
    }

    let mut hasher = Sha256::new();
    hasher.update(b"LopHocTin::MachineID::thanhpv::");
    hasher.update(raw.as_bytes());
    let hex = format!("{:X}", hasher.finalize());
    format!("LHT-{}-{}-{}", &hex[0..4], &hex[4..8], &hex[8..12])
}

pub fn normalize_mc(mc: &str) -> String {
    mc.chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .collect::<String>()
        .to_uppercase()
}

fn decode_hex32(hex: &str) -> Result<[u8; 32], String> {
    if hex.len() != 64 {
        return Err("Public key length invalid".to_string());
    }
    let mut out = [0u8; 32];
    for i in 0..32 {
        out[i] = u8::from_str_radix(&hex[i * 2..i * 2 + 2], 16)
            .map_err(|_| "Invalid hex pubkey".to_string())?;
    }
    Ok(out)
}

/// Verifies ONLY the Ed25519 signature of an activation key (used for Student sync from Teacher).
fn verify_key_signature_only(key_str: &str) -> Result<LicensePayload, String> {
    let trimmed = key_str.trim();
    let parts: Vec<&str> = trimmed.split('.').collect();
    if parts.len() != 3 || parts[0] != "LHTKEY" {
        return Err("Định dạng mã kích hoạt không hợp lệ (phải bắt đầu bằng LHTKEY.)".to_string());
    }

    let payload_bytes = B64URL
        .decode(parts[1])
        .map_err(|_| "Mã kích hoạt bị hỏng (payload)".to_string())?;
    let sig_bytes = B64URL
        .decode(parts[2])
        .map_err(|_| "Mã kích hoạt bị hỏng (chữ ký)".to_string())?;

    let pub_bytes = decode_hex32(LICENSE_PUBKEY_HEX)?;
    let vk = VerifyingKey::from_bytes(&pub_bytes).map_err(|_| "Khóa công khai không hợp lệ".to_string())?;
    let sig = Signature::from_slice(&sig_bytes).map_err(|_| "Chữ ký số không hợp lệ".to_string())?;

    vk.verify(&payload_bytes, &sig)
        .map_err(|_| "Mã kích hoạt không hợp lệ hoặc không phải do tác giả Phạm Văn Thành cấp!".to_string())?;

    let payload: LicensePayload = serde_json::from_slice(&payload_bytes)
        .map_err(|_| "Dữ liệu mã kích hoạt không đọc được".to_string())?;

    Ok(payload)
}

/// Verifies an activation key string of format: LHTKEY.<payload_b64>.<sig_b64> for a specific machine.
fn verify_key_for_machine(key_str: &str, machine_code: &str) -> Result<LicensePayload, String> {
    let payload = verify_key_signature_only(key_str)?;

    if normalize_mc(&payload.mc) != normalize_mc(machine_code) {
        return Err(format!(
            "Mã kích hoạt này thuộc máy khác, không khớp với mã máy {}!",
            machine_code
        ));
    }

    Ok(payload)
}

fn load_or_init_state(mc: &str, today: NaiveDate) -> StoredLicenseState {
    let path = state_path();
    let today_s = today.format("%Y-%m-%d").to_string();

    if let Ok(text) = fs::read_to_string(&path) {
        if let Ok(mut st) = serde_json::from_str::<StoredLicenseState>(&text) {
            let expected = compute_tag(&st.first_seen, &st.last_seen, &st.activated_key, mc);
            if st.tag == expected {
                // Keep monotonic last_seen to deter clock rollback
                if let Ok(last_d) = NaiveDate::parse_from_str(&st.last_seen, "%Y-%m-%d") {
                    if today > last_d {
                        st.last_seen = today_s;
                        st.tag = compute_tag(&st.first_seen, &st.last_seen, &st.activated_key, mc);
                        let _ = save_state(&st);
                    }
                }
                return st;
            }
        }
    }

    let st = StoredLicenseState {
        first_seen: today_s.clone(),
        last_seen: today_s.clone(),
        activated_key: None,
        teacher_synced_key: None,
        tag: compute_tag(&today_s, &today_s, &None, mc),
    };
    let _ = save_state(&st);
    st
}

fn save_state(st: &StoredLicenseState) -> Result<(), String> {
    let path = state_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(st).map_err(|e| e.to_string())?;
    fs::write(&path, json).map_err(|e| e.to_string())
}

pub fn check_license_status() -> LicenseStatus {
    let mc = get_machine_code();
    let today = Local::now().date_naive();
    let st = load_or_init_state(&mc, today);

    // 1. Check activated Ed25519 key first
    if let Some(ref key) = st.activated_key {
        if let Ok(payload) = verify_key_for_machine(key, &mc) {
            if payload.kind == "lifetime" {
                return LicenseStatus {
                    machine_code: mc,
                    state: "active".to_string(),
                    days_left: None,
                    kind: "Vĩnh viễn (Phi thương mại)".to_string(),
                    licensee: if payload.who.is_empty() {
                        "Đã kích hoạt".to_string()
                    } else {
                        payload.who
                    },
                    expiry: None,
                    message: "Phần mềm đã được kích hoạt bản quyền đầy đủ.".to_string(),
                };
            }
            if let Some(ref exp_s) = payload.exp {
                if let Ok(exp_d) = NaiveDate::parse_from_str(exp_s, "%Y-%m-%d") {
                    let ref_date = NaiveDate::parse_from_str(&st.last_seen, "%Y-%m-%d")
                        .map(|d| d.max(today))
                        .unwrap_or(today);
                    let left = (exp_d - ref_date).num_days();
                    if left >= 0 {
                        return LicenseStatus {
                            machine_code: mc,
                            state: "active".to_string(),
                            days_left: Some(left),
                            kind: "Có thời hạn".to_string(),
                            licensee: payload.who,
                            expiry: Some(exp_s.clone()),
                            message: format!("Bản quyền hợp lệ — còn {left} ngày (đến {exp_s})."),
                        };
                    }
                }
            }
        }
    }

    // 2. Check Teacher-synced Ed25519 key (valid ONLY when this PC is in Student role)
    if crate::config::load_app_config().role == "student" {
        if let Some(ref tkey) = st.teacher_synced_key {
            if let Ok(payload) = verify_key_signature_only(tkey) {
                let who_label = if payload.who.is_empty() {
                    "Theo Máy Giáo Viên".to_string()
                } else {
                    format!("{} (Theo Máy GV)", payload.who)
                };
                if payload.kind == "lifetime" {
                    return LicenseStatus {
                        machine_code: mc,
                        state: "active".to_string(),
                        days_left: None,
                        kind: "Kích hoạt theo Máy Giáo Viên".to_string(),
                        licensee: who_label,
                        expiry: None,
                        message: "Máy học sinh đã được kích hoạt bản quyền theo Máy Giáo Viên.".to_string(),
                    };
                }
                if let Some(ref exp_s) = payload.exp {
                    if let Ok(exp_d) = NaiveDate::parse_from_str(exp_s, "%Y-%m-%d") {
                        let ref_date = NaiveDate::parse_from_str(&st.last_seen, "%Y-%m-%d")
                            .map(|d| d.max(today))
                            .unwrap_or(today);
                        let left = (exp_d - ref_date).num_days();
                        if left >= 0 {
                            return LicenseStatus {
                                machine_code: mc,
                                state: "active".to_string(),
                                days_left: Some(left),
                                kind: "Kích hoạt theo Máy Giáo Viên".to_string(),
                                licensee: who_label,
                                expiry: Some(exp_s.clone()),
                                message: format!(
                                    "Máy học sinh đã kích hoạt theo Máy Giáo Viên — còn {left} ngày (đến {exp_s})."
                                ),
                            };
                        }
                    }
                }
            }
        }
    }

    // 3. Otherwise evaluate 7-day trial
    let first = NaiveDate::parse_from_str(&st.first_seen, "%Y-%m-%d").unwrap_or(today);
    let last = NaiveDate::parse_from_str(&st.last_seen, "%Y-%m-%d").unwrap_or(today);
    let effective_today = today.max(last);
    let used = (effective_today - first).num_days().max(0);
    let remaining = TRIAL_DAYS - used;

    if remaining > 0 {
        LicenseStatus {
            machine_code: mc,
            state: "trial".to_string(),
            days_left: Some(remaining),
            kind: "Dùng thử 7 ngày".to_string(),
            licensee: "Chưa kích hoạt".to_string(),
            expiry: None,
            message: format!("Đang dùng thử: còn {remaining} ngày. Liên hệ Zalo 0962999920 (Phạm Văn Thành) để nhận mã kích hoạt miễn phí."),
        }
    } else {
        LicenseStatus {
            machine_code: mc,
            state: "expired".to_string(),
            days_left: Some(0),
            kind: "Hết hạn dùng thử".to_string(),
            licensee: "Chưa kích hoạt".to_string(),
            expiry: None,
            message: "Đã hết 7 ngày dùng thử! Vui lòng gửi Mã máy tới Zalo 0962999920 (Phạm Văn Thành) để nhận mã mở khóa miễn phí.".to_string(),
        }
    }
}

pub fn activate_license_key(key_str: &str) -> Result<LicenseStatus, String> {
    let mc = get_machine_code();
    let _payload = verify_key_for_machine(key_str, &mc)?;
    let today = Local::now().date_naive();
    let mut st = load_or_init_state(&mc, today);
    st.activated_key = Some(key_str.trim().to_string());
    st.tag = compute_tag(&st.first_seen, &st.last_seen, &st.activated_key, &mc);
    save_state(&st)?;
    Ok(check_license_status())
}

/// Returns this Teacher PC's own valid signed activation key so it can be shared with connected Student PCs.
pub fn get_teacher_shareable_key() -> Option<String> {
    let mc = get_machine_code();
    let today = Local::now().date_naive();
    let st = load_or_init_state(&mc, today);
    let key = st.activated_key?;
    let payload = verify_key_for_machine(&key, &mc).ok()?;
    if payload.kind == "lifetime" {
        return Some(key);
    }
    if let Some(ref exp_s) = payload.exp {
        if let Ok(exp_d) = NaiveDate::parse_from_str(exp_s, "%Y-%m-%d") {
            let ref_date = NaiveDate::parse_from_str(&st.last_seen, "%Y-%m-%d")
                .map(|d| d.max(today))
                .unwrap_or(today);
            if (exp_d - ref_date).num_days() >= 0 {
                return Some(key);
            }
        }
    }
    None
}

/// Activates a Student PC using the Teacher PC's Ed25519-signed activation key.
pub fn activate_from_teacher_key(teacher_key: &str) -> Result<LicenseStatus, String> {
    let payload = verify_key_signature_only(teacher_key)?;
    let today = Local::now().date_naive();
    if payload.kind != "lifetime" {
        if let Some(ref exp_s) = payload.exp {
            if let Ok(exp_d) = NaiveDate::parse_from_str(exp_s, "%Y-%m-%d") {
                if (exp_d - today).num_days() < 0 {
                    return Err("Bản quyền Máy Giáo Viên đã hết hạn.".to_string());
                }
            }
        }
    }
    let mc = get_machine_code();
    let mut st = load_or_init_state(&mc, today);
    st.teacher_synced_key = Some(teacher_key.trim().to_string());
    st.tag = compute_tag(&st.first_seen, &st.last_seen, &st.activated_key, &mc);
    save_state(&st)?;
    Ok(check_license_status())
}
