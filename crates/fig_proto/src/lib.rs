//! Protocol buffer definitions

pub mod fig;
pub mod fig_common;
pub mod figterm;
pub mod hooks;
pub mod local;
pub(crate) mod proto;
pub mod remote_hooks;
pub mod util;
use std::fmt::Debug;
use std::mem::size_of;
use std::num::TryFromIntError;

use bytes::{Buf, Bytes, BytesMut};
pub use prost;
use prost::{DecodeError, Message};
use thiserror::Error;

pub mod remote {
    pub use crate::proto::remote::*;
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FigMessageType {
    Protobuf,
}

impl FigMessageType {
    pub const fn header(&self) -> &'static [u8] {
        match self {
            FigMessageType::Protobuf => b"fig-pbuf",
        }
    }
}

/// A fig message
///
/// The format of a fig message is:
///
///   - The header `\x1b@`
///   - The type of the message (must be 8 bytes)
///     - `fig-pbuf` - Protocol Buffer
///   - The length of the remainder of the message encoded as a big endian u64
///   - The message, encoded as protobuf
#[derive(Debug, Clone)]
pub struct FigMessage {
    pub inner: Bytes,
    pub message_type: FigMessageType,
}

#[derive(Debug)]
pub enum FigMessageComponent {
    Header,
    BodySize,
    Body,
}

/// Maximum accepted IPC frame payload size (16 MiB) to prevent OOM DoS from corrupted or malicious lengths.
pub const MAX_MESSAGE_SIZE: usize = 16 * 1024 * 1024;

#[derive(Debug, Error)]
pub enum FigMessageParseError {
    /// The missing component and the needed bytes
    #[error("incomplete message, missing {0:?}")]
    Incomplete(FigMessageComponent, usize),
    #[error("invalid message header {0} (raw type {1})")]
    InvalidHeader(String, String),
    #[error("invalid message type")]
    InvalidMessageType([u8; 8]),
    #[error("message size {size} exceeds maximum allowed {max}")]
    MessageTooLarge { size: usize, max: usize },
    #[error("failed to convert int: {0}")]
    TryFromInt(#[from] TryFromIntError),
    #[error(transparent)]
    Io(#[from] std::io::Error),
}

#[derive(Debug, Error)]
pub enum FigMessageDecodeError {
    #[error("name is not a valid protobuf: {0}")]
    NameNotValid(String),
    #[error(transparent)]
    ProstDecode(#[from] DecodeError),
}

#[derive(Debug, Error)]
pub enum FigMessageEncodeError {
    #[error(transparent)]
    IntError(#[from] std::num::TryFromIntError),
    #[error(transparent)]
    IoError(#[from] std::io::Error),
}

impl FigMessage {
    pub fn encode_buf(&self, dst: &mut BytesMut) -> Result<(), FigMessageEncodeError> {
        let body = &self.inner;
        let message_type = self.message_type;

        let message_len: u64 = body.len().try_into()?;
        let message_len_be = message_len.to_be_bytes();

        dst.reserve(b"\x1b@".len() + message_type.header().len() + message_len_be.len() + body.len());
        dst.extend_from_slice(b"\x1b@");
        dst.extend_from_slice(message_type.header());
        dst.extend_from_slice(&message_len_be);
        dst.extend_from_slice(body);

        Ok(())
    }

    pub fn to_encoded(&self) -> Result<Bytes, FigMessageEncodeError> {
        let mut inner: BytesMut = BytesMut::new();
        self.encode_buf(&mut inner)?;
        Ok(inner.freeze())
    }

    pub fn encode(message_type: FigMessageType, body: Bytes) -> Result<Bytes, FigMessageEncodeError> {
        let msg = Self {
            inner: Bytes::from(body.to_vec()),
            message_type,
        };

        let mut inner: BytesMut = BytesMut::new();
        msg.encode_buf(&mut inner)?;

        Ok(inner.freeze())
    }

    pub fn parse(src: &mut impl bytes::Buf) -> Result<(usize, FigMessage), FigMessageParseError> {
        if src.remaining() < 10 {
            return Err(FigMessageParseError::Incomplete(
                FigMessageComponent::Header,
                10 - src.remaining(),
            ));
        }

        let mut header = [0; 2];
        src.copy_to_slice(&mut header);
        if header[0] != b'\x1b' || header[1] != b'@' {
            let mut message_type_buf = [0; 8];
            src.copy_to_slice(&mut message_type_buf);
            return Err(FigMessageParseError::InvalidHeader(
                hex::encode(header),
                hex::encode(message_type_buf),
            ));
        }

        let mut message_type_buf = [0; 8];
        src.copy_to_slice(&mut message_type_buf);
        let message_type = match &message_type_buf {
            b"fig-pbuf" => FigMessageType::Protobuf,
            _ => return Err(FigMessageParseError::InvalidMessageType(message_type_buf)),
        };

        if src.remaining() < size_of::<u64>() {
            return Err(FigMessageParseError::Incomplete(
                FigMessageComponent::BodySize,
                size_of::<u64>() - src.remaining(),
            ));
        }

        let len: usize = src.get_u64().try_into()?;
        if len > MAX_MESSAGE_SIZE {
            return Err(FigMessageParseError::MessageTooLarge {
                size: len,
                max: MAX_MESSAGE_SIZE,
            });
        }

        if src.remaining() < len {
            return Err(FigMessageParseError::Incomplete(
                FigMessageComponent::Body,
                len - src.remaining(),
            ));
        }

        let mut inner = vec![0; len];
        src.copy_to_slice(&mut inner);

        let message_len = 10 + size_of::<u64>() + len;

        Ok((
            message_len,
            FigMessage {
                inner: Bytes::from(inner),
                message_type,
            },
        ))
    }

    pub fn decode<T>(self) -> Result<T, FigMessageDecodeError>
    where
        T: Message + Default,
    {
        match self.message_type {
            FigMessageType::Protobuf => Ok(T::decode(self.inner)?),
        }
    }
}

impl std::ops::Deref for FigMessage {
    type Target = Bytes;

    fn deref(&self) -> &Self::Target {
        &self.inner
    }
}

/// A trait for types that can be converted to a FigProtobuf
pub trait FigProtobufEncodable: Debug + Send + Sync {
    /// Encodes a protobuf message into a fig message
    fn encode_fig_protobuf(&self) -> Result<Bytes, FigMessageEncodeError>;
}

impl<T: Message + Debug> FigProtobufEncodable for T {
    fn encode_fig_protobuf(&self) -> Result<Bytes, FigMessageEncodeError> {
        FigMessage::encode(FigMessageType::Protobuf, self.encode_to_vec().into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_message() -> local::LocalMessage {
        let ctx = local::ShellContext {
            pid: Some(123),
            ttys: Some("/dev/pty123".into()),
            process_name: Some("/bin/bash".into()),
            current_working_directory: Some("/home/user".into()),
            session_id: None,
            terminal: None,
            hostname: None,
            shell_path: Some("/bin/bash".into()),
            wsl_distro: None,
            environment_variables: vec![],
            qterm_version: None,
            preexec: Some(false),
            osc_lock: Some(true),
            alias: Some("alias abc='abc d'\n".into()),
        };
        let hook = hooks::new_edit_buffer_hook(Some(ctx), "test", 2, 3, None);
        hooks::hook_to_message(hook)
    }

    #[test]
    fn test_to_fig_pbuf_round_trip() {
        let message = test_message();
        let encoded = message.encode_fig_protobuf().unwrap();
        assert_eq!(&encoded[..10], b"\x1b@fig-pbuf");

        let mut cursor = std::io::Cursor::new(&encoded);
        let (len, parsed) = FigMessage::parse(&mut cursor).unwrap();
        assert_eq!(len, encoded.len());
        let decoded: local::LocalMessage = parsed.decode().unwrap();
        assert_eq!(message, decoded);
    }

    #[test]
    fn rejects_oversized_frame_without_allocating() {
        let mut frame = Vec::new();
        frame.extend_from_slice(b"\x1b@fig-pbuf");
        frame.extend_from_slice(&((MAX_MESSAGE_SIZE as u64) + 1).to_be_bytes());
        let mut cursor = std::io::Cursor::new(&frame);
        let err = FigMessage::parse(&mut cursor).unwrap_err();
        assert!(matches!(err, FigMessageParseError::MessageTooLarge { .. }));
    }
}
