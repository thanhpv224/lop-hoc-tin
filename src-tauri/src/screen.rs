// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use image::{codecs::jpeg::JpegEncoder, imageops::FilterType, DynamicImage};
use std::io::Cursor;
use xcap::Monitor;

/// Captures primary display and encodes a fast resized JPEG.
/// Runs on a blocking worker thread so the async runtime and UI never stall.
pub fn capture_jpeg(target_width: u32, quality: u8) -> Result<Vec<u8>, String> {
    let monitors = Monitor::all().map_err(|e| format!("Không thể lấy danh sách màn hình: {e}"))?;
    let primary = monitors
        .into_iter()
        .find(|m| m.is_primary())
        .or_else(|| Monitor::all().ok()?.into_iter().next())
        .ok_or_else(|| "Không tìm thấy màn hình chính".to_string())?;

    let rgba = primary
        .capture_image()
        .map_err(|e| format!("Lỗi chụp màn hình: {e}"))?;

    let dyn_img = DynamicImage::ImageRgba8(rgba);
    let resized = if target_width > 0 && dyn_img.width() > target_width {
        let new_h = (dyn_img.height() as u64 * target_width as u64 / dyn_img.width() as u64) as u32;
        // Use sharper CatmullRom filter for HD/Remote Control captures so desktop text stays crisp
        let filter = if target_width >= 1280 {
            FilterType::CatmullRom
        } else {
            FilterType::Triangle
        };
        dyn_img.resize_exact(target_width, new_h.max(1), filter)
    } else {
        dyn_img
    };

    let rgb = resized.to_rgb8();
    let mut out = Cursor::new(Vec::with_capacity(64 * 1024));
    let mut encoder = JpegEncoder::new_with_quality(&mut out, quality);
    encoder
        .encode_image(&rgb)
        .map_err(|e| format!("Lỗi nén JPEG: {e}"))?;

    Ok(out.into_inner())
}
