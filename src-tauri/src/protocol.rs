// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Modern Computer Lab Management System
// Author: thanhpv

use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tokio::io::{AsyncReadExt, AsyncWriteExt};

pub const DEFAULT_TCP_PORT: u16 = 5600;
pub const DEFAULT_UDP_PORT: u16 = 5601;
pub const MAX_PACKET_BYTES: usize = 64 * 1024 * 1024; // 64 MB

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PacketHeader {
    pub cmd: String,
    #[serde(default)]
    pub payload: serde_json::Value,
}

#[derive(Debug, Clone)]
pub struct Packet {
    pub header: PacketHeader,
    pub binary: Vec<u8>,
}

/// Hardware-accelerated AES-256-GCM channel (replaces slow pure-Python BigInt XOR).
#[derive(Clone)]
pub struct CryptoChannel {
    cipher: Aes256Gcm,
}

impl CryptoChannel {
    pub fn from_passphrase(passphrase: &str) -> Self {
        let mut hasher = Sha256::new();
        hasher.update(b"lop-hoc-tin::v1::thanhpv::");
        hasher.update(passphrase.as_bytes());
        let key_bytes = hasher.finalize();
        let cipher = Aes256Gcm::new_from_slice(&key_bytes).expect("SHA-256 produces 32-byte key");
        Self { cipher }
    }

    pub async fn write_packet<W: AsyncWriteExt + Unpin>(
        &self,
        writer: &mut W,
        header: &PacketHeader,
        binary: &[u8],
    ) -> Result<(), String> {
        let header_json = serde_json::to_vec(header).map_err(|e| e.to_string())?;
        let mut plain = Vec::with_capacity(4 + header_json.len() + binary.len());
        plain.extend_from_slice(&(header_json.len() as u32).to_be_bytes());
        plain.extend_from_slice(&header_json);
        plain.extend_from_slice(binary);

        let nonce_bytes: [u8; 12] = rand::random();
        let nonce = Nonce::from_slice(&nonce_bytes);
        let encrypted = self
            .cipher
            .encrypt(nonce, plain.as_ref())
            .map_err(|e| format!("Encrypt error: {e}"))?;

        let total_len = (12 + encrypted.len()) as u32;
        writer
            .write_all(&total_len.to_be_bytes())
            .await
            .map_err(|e| e.to_string())?;
        writer
            .write_all(&nonce_bytes)
            .await
            .map_err(|e| e.to_string())?;
        writer
            .write_all(&encrypted)
            .await
            .map_err(|e| e.to_string())?;
        writer.flush().await.map_err(|e| e.to_string())
    }

    pub async fn read_packet<R: AsyncReadExt + Unpin>(
        &self,
        reader: &mut R,
    ) -> Result<Packet, String> {
        let mut len_buf = [0u8; 4];
        reader
            .read_exact(&mut len_buf)
            .await
            .map_err(|e| e.to_string())?;
        let total_len = u32::from_be_bytes(len_buf) as usize;
        if total_len < 12 || total_len > MAX_PACKET_BYTES {
            return Err(format!("Invalid packet size: {total_len}"));
        }

        let mut frame = vec![0u8; total_len];
        reader
            .read_exact(&mut frame)
            .await
            .map_err(|e| e.to_string())?;

        let nonce = Nonce::from_slice(&frame[..12]);
        let plain = self
            .cipher
            .decrypt(nonce, &frame[12..])
            .map_err(|_| "Giải mã thất bại — sai mật khẩu phòng máy hoặc gói tin bị hỏng".to_string())?;

        if plain.len() < 4 {
            return Err("Malformed packet payload".to_string());
        }
        let header_len = u32::from_be_bytes([plain[0], plain[1], plain[2], plain[3]]) as usize;
        if 4 + header_len > plain.len() {
            return Err("Invalid header length".to_string());
        }

        let header: PacketHeader =
            serde_json::from_slice(&plain[4..4 + header_len]).map_err(|e| e.to_string())?;
        let binary = plain[4 + header_len..].to_vec();

        Ok(Packet { header, binary })
    }
}
