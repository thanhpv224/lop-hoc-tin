// Copyright (c) 2026 Phạm Văn Thành (thanhpv). All rights reserved.
// Project: Lớp Học Tin — Gemini AI Client (Lesson Planner & CV 7991 Question Generator)
// Author: Phạm Văn Thành (thanhpv) — Zalo: 0962999920

use serde_json::json;
use std::time::Duration;

/// Calls Google Gemini API (generateContent) cleanly from Rust backend.
pub async fn call_gemini(api_key: &str, model: &str, prompt: &str) -> Result<String, String> {
    let key = api_key.trim();
    if key.is_empty() {
        return Err("Chưa nhập Gemini API Key! Hãy vào Cài đặt hoặc khung AI để nhập khóa API miễn phí từ aistudio.google.com.".to_string());
    }
    let m = if model.trim().is_empty() {
        "gemini-2.5-flash"
    } else {
        model.trim()
    };

    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={key}"
    );

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(90))
        .build()
        .map_err(|e| e.to_string())?;

    let body = json!({
        "contents": [{
            "parts": [{ "text": prompt }]
        }],
        "generationConfig": {
            "temperature": 0.65
        }
    });

    let resp = client
        .post(&url)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Không thể kết nối máy chủ Gemini AI: {e}"))?;

    let status = resp.status();
    let v: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| format!("Phản hồi từ Gemini không hợp lệ: {e}"))?;

    if !status.is_success() {
        let msg = v
            .pointer("/error/message")
            .and_then(|x| x.as_str())
            .unwrap_or("Lỗi API không xác định");
        return Err(format!("Gemini API báo lỗi ({status}): {msg}"));
    }

    let text = v
        .pointer("/candidates/0/content/parts/0/text")
        .and_then(|x| x.as_str())
        .ok_or_else(|| "Gemini không trả về nội dung văn bản".to_string())?;

    Ok(text.to_string())
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct GeminiModelInfo {
    pub id: String,
    pub display_name: String,
}

/// Fetches the live list of text-generation Gemini models available for the user's API Key.
pub async fn list_gemini_models(api_key: &str) -> Result<Vec<GeminiModelInfo>, String> {
    let key = api_key.trim();
    if key.is_empty() {
        return Err("Hãy nhập Gemini API Key trước khi tải danh sách mô hình!".to_string());
    }

    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key={key}"
    );
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| e.to_string())?;

    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Không kết nối được máy chủ Gemini: {e}"))?;

    let status = resp.status();
    let v: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| format!("Phản hồi không hợp lệ: {e}"))?;

    if !status.is_success() {
        let msg = v
            .pointer("/error/message")
            .and_then(|x| x.as_str())
            .unwrap_or("Không thể lấy danh sách mô hình");
        return Err(format!("Gemini API báo lỗi ({status}): {msg}"));
    }

    let mut out = Vec::new();
    if let Some(arr) = v.get("models").and_then(|m| m.as_array()) {
        for item in arr {
            let methods = item
                .get("supportedGenerationMethods")
                .and_then(|m| m.as_array());
            let supports_gen = methods
                .map(|a| a.iter().any(|x| x.as_str() == Some("generateContent")))
                .unwrap_or(false);
            if !supports_gen {
                continue;
            }
            let raw_name = item.get("name").and_then(|x| x.as_str()).unwrap_or("");
            let id = raw_name.strip_prefix("models/").unwrap_or(raw_name).to_string();
            let lower = id.to_lowercase();
            if !lower.starts_with("gemini-")
                || lower.contains("embedding")
                || lower.contains("tts")
                || lower.contains("image")
                || lower.contains("audio")
                || lower.contains("robotics")
            {
                continue;
            }
            let display_name = item
                .get("displayName")
                .and_then(|x| x.as_str())
                .unwrap_or(&id)
                .to_string();
            out.push(GeminiModelInfo { id, display_name });
        }
    }

    // Sort newest versions first (reverse alphabetical puts 4/3.8/3.6/3.1/2.5 at top)
    out.sort_by(|a, b| b.id.cmp(&a.id));
    Ok(out)
}
