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
