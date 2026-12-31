// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use std::fs::{self, File};
use std::io::{Cursor, Read, Write};
use std::path::{Path, PathBuf};
use walkdir::WalkDir;
use zip::{write::SimpleFileOptions, CompressionMethod, ZipArchive, ZipWriter};

/// Returns the user's true Desktop path on Windows (handles OneDrive & redirected Desktop via Shell API).
pub fn desktop_dir() -> PathBuf {
    #[cfg(windows)]
    {
        if let Some(p) = windows_known_desktop_dir() {
            return p;
        }
    }

    // Fallback 1: OneDrive redirected Desktop environment variables
    for env_key in ["OneDrive", "OneDriveCommercial", "OneDriveConsumer"] {
        if let Ok(od) = std::env::var(env_key) {
            let p = PathBuf::from(od).join("Desktop");
            if p.exists() {
                return p;
            }
        }
    }

    // Fallback 2: Standard USERPROFILE\Desktop or USERPROFILE\OneDrive\Desktop
    if let Ok(profile) = std::env::var("USERPROFILE") {
        let standard = PathBuf::from(&profile).join("Desktop");
        if standard.exists() {
            return standard;
        }
        let onedrive = PathBuf::from(&profile).join("OneDrive").join("Desktop");
        if onedrive.exists() {
            return onedrive;
        }
        return standard;
    }

    std::env::temp_dir()
}

#[cfg(windows)]
fn windows_known_desktop_dir() -> Option<PathBuf> {
    use windows_sys::Win32::System::Com::CoTaskMemFree;
    use windows_sys::Win32::UI::Shell::{FOLDERID_Desktop, SHGetKnownFolderPath};

    unsafe {
        let mut raw_ptr: *mut u16 = std::ptr::null_mut();
        let hr = SHGetKnownFolderPath(
            &FOLDERID_Desktop,
            0,
            std::ptr::null_mut(),
            &mut raw_ptr,
        );
        if hr == 0 && !raw_ptr.is_null() {
            let mut len = 0usize;
            while *raw_ptr.add(len) != 0 {
                len += 1;
            }
            let slice = std::slice::from_raw_parts(raw_ptr, len);
            let path_str = String::from_utf16_lossy(slice);
            CoTaskMemFree(raw_ptr as *const core::ffi::c_void);
            if !path_str.is_empty() {
                return Some(PathBuf::from(path_str));
            }
        } else if !raw_ptr.is_null() {
            CoTaskMemFree(raw_ptr as *const core::ffi::c_void);
        }
    }
    None
}

/// Packs a folder into an in-memory ZIP archive (for Student -> Teacher work collection).
pub fn zip_folder_to_bytes(folder: &Path) -> Result<Vec<u8>, String> {
    if !folder.exists() {
        return Err(format!("Không tìm thấy thư mục: {}", folder.display()));
    }
    let mut cursor = Cursor::new(Vec::new());
    {
        let mut zip = ZipWriter::new(&mut cursor);
        let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

        for entry in WalkDir::new(folder).into_iter().filter_map(|e| e.ok()) {
            let path = entry.path();
            if path.is_file() {
                let rel = path
                    .strip_prefix(folder)
                    .unwrap_or(path)
                    .to_string_lossy()
                    .replace('\\', "/");
                zip.start_file(rel, options).map_err(|e| e.to_string())?;
                let mut f = File::open(path).map_err(|e| e.to_string())?;
                let mut buf = Vec::new();
                f.read_to_end(&mut buf).map_err(|e| e.to_string())?;
                zip.write_all(&buf).map_err(|e| e.to_string())?;
            }
        }
        zip.finish().map_err(|e| e.to_string())?;
    }
    Ok(cursor.into_inner())
}

/// Unpacks a received ZIP byte slice safely into a destination folder (preventing zip-slip).
pub fn unzip_bytes_to_folder(data: &[u8], dest: &Path) -> Result<usize, String> {
    fs::create_dir_all(dest).map_err(|e| e.to_string())?;
    let reader = Cursor::new(data);
    let mut archive = ZipArchive::new(reader).map_err(|e| e.to_string())?;
    let mut count = 0usize;

    for i in 0..archive.len() {
        let mut file = archive.by_index(i).map_err(|e| e.to_string())?;
        let Some(rel_path) = file.enclosed_name() else {
            continue;
        };
        let out_path = dest.join(rel_path);
        if file.is_dir() {
            fs::create_dir_all(&out_path).map_err(|e| e.to_string())?;
        } else {
            if let Some(parent) = out_path.parent() {
                fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            let mut out = File::create(&out_path).map_err(|e| e.to_string())?;
            std::io::copy(&mut file, &mut out).map_err(|e| e.to_string())?;
            count += 1;
        }
    }
    Ok(count)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_desktop_dir_not_system32() {
        let d = desktop_dir();
        let s = d.to_string_lossy().to_lowercase();
        println!("Resolved Desktop dir: {}", d.display());
        assert!(!s.contains("system32"), "Desktop dir must never be system32: {s}");
        assert!(d.exists(), "Resolved Desktop dir should exist: {}", d.display());
    }
}
