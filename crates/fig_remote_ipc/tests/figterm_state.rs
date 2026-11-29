use std::collections::HashMap;
use std::sync::Arc;
use std::sync::atomic::AtomicU64;

use fig_remote_ipc::figterm::{EditBuffer, FigtermCommand, FigtermSession, FigtermState, InterceptMode};
use tokio::sync::broadcast;
use tokio::time::Instant;
use uuid::Uuid;

fn make_session(id: Uuid, secret: &str) -> FigtermSession {
    let (sender, _rx) = flume::unbounded();
    let (on_close_tx, _on_close_rx) = broadcast::channel(1);
    FigtermSession {
        id,
        secret: secret.to_owned(),
        sender,
        writer: None,
        dead_since: None,
        edit_buffer: EditBuffer::default(),
        last_receive: Instant::now(),
        context: None,
        terminal_cursor_coordinates: None,
        response_map: HashMap::new(),
        nonce_counter: Arc::new(AtomicU64::new(0)),
        on_close_tx,
        intercept: InterceptMode::Unlocked,
        intercept_global: InterceptMode::Unlocked,
    }
}

#[test]
fn insert_update_and_most_recent_tracking() {
    let state = FigtermState::new();
    let first = Uuid::new_v4();
    let second = Uuid::new_v4();

    state.insert(make_session(first, "s1"));
    state.insert(make_session(second, "s2"));

    // Most recent is the last inserted session.
    assert_eq!(state.with_most_recent(|s| s.id), Some(second));

    // Updating the first session promotes it to most_recent.
    let updated = state.with_update(first, |s| {
        s.edit_buffer.text = "git status".into();
        s.edit_buffer.cursor = 10;
        s.id
    });
    assert_eq!(updated, Some(first));
    assert_eq!(
        state.with_most_recent(|s| s.edit_buffer.text.clone()),
        Some("git status".into())
    );
    assert_eq!(state.with_maybe_id(&None, |s| s.id), Some(first));
    assert_eq!(state.with_maybe_id(&Some(second), |s| s.id), Some(second));
}

#[test]
fn dead_sessions_are_skipped_by_with_update_and_with_most_recent() {
    let state = FigtermState::new();
    let id = Uuid::new_v4();
    let mut session = make_session(id, "secret");
    session.dead_since = Some(Instant::now());
    state.insert(session);

    assert!(state.with_most_recent(|s| s.id).is_none());
    assert!(state.with_update(id, |s| s.id).is_none());
    // Direct lookup by ID still finds the record for cleanup/reconnect.
    assert_eq!(state.with(&id, |s| s.secret.clone()), Some("secret".into()));
}

#[test]
fn remove_id_clears_most_recent_only_when_matching() {
    let state = FigtermState::new();
    let first = Uuid::new_v4();
    let second = Uuid::new_v4();
    state.insert(make_session(first, "s1"));
    state.insert(make_session(second, "s2"));

    // Removing non-most-recent preserves most_recent.
    assert!(state.remove_id(&first).is_some());
    assert_eq!(state.with_most_recent(|s| s.id), Some(second));

    // Removing most_recent clears it.
    assert!(state.remove_id(&second).is_some());
    assert!(state.with_most_recent(|s| s.id).is_none());
    assert!(state.most_recent().is_none());
}

#[test]
fn intercept_mode_and_run_process_command_builders() {
    assert_eq!(InterceptMode::from(true), InterceptMode::Locked);
    assert_eq!(InterceptMode::from(false), InterceptMode::Unlocked);
    assert!(bool::from(InterceptMode::Locked));
    assert!(!bool::from(InterceptMode::Unlocked));

    let (cmd, _rx) =
        FigtermCommand::run_process("git".into(), vec!["status".into()], Some("/tmp".into()), vec![], None);
    match cmd {
        FigtermCommand::RunProcess {
            executable, arguments, ..
        } => {
            assert_eq!(executable, "git");
            assert_eq!(arguments, vec!["status"]);
        },
        other => panic!("unexpected command variant: {other:?}"),
    }
}
