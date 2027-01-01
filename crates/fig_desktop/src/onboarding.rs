//! Telemetry for the dashboard's permission gate.
//!
//! A fresh install holds its events until the user has seen the telemetry toggle, which sits on
//! the gate (`fig_telemetry::hold_until_consent`). The hold used to end only once the gate passed,
//! so a user who got stuck on it sent nothing at all. It now also ends when the user acts on the
//! gate, or closes it or quits after it has been on screen for a few seconds, with the toggle's
//! value at that moment.
//!
//! The dashboard reports what the gate shows over the IPC bridge, as
//! `__ec_onboarding__{"type": ...}` messages. Only the fixed shapes in [`Message`] are accepted,
//! so a webview cannot put arbitrary data into an event.

use std::sync::Mutex;
use std::time::{Duration, Instant};

use serde::Deserialize;
use serde_json::{Value, json};
use tracing::warn;

pub const IPC_PREFIX: &str = "__ec_onboarding__";

/// How long the gate must have been on screen before closing it counts as having seen the
/// telemetry toggle.
const MIN_VISIBLE: Duration = Duration::from_secs(3);
/// How long quitting waits for the gate-closed event to be sent.
const QUIT_SEND_TIMEOUT: Duration = Duration::from_secs(3);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Step {
    Accessibility,
    ShellIntegration,
    InputMethod,
}

impl Step {
    fn as_str(self) -> &'static str {
        match self {
            Self::Accessibility => "accessibility",
            Self::ShellIntegration => "shell_integration",
            Self::InputMethod => "input_method",
        }
    }
}

/// What a repair button led to, checked right after it ran.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Outcome {
    Ready,
    /// Nothing failed, but the step is not done yet, e.g. Accessibility while the user is still
    /// in System Settings.
    Pending,
    InstallError,
    CheckError,
}

impl Outcome {
    fn as_str(self) -> &'static str {
        match self {
            Self::Ready => "ready",
            Self::Pending => "pending",
            Self::InstallError => "install_error",
            Self::CheckError => "check_error",
        }
    }
}

#[derive(Debug, PartialEq, Eq, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum Message {
    /// The gate is on screen with these required steps left.
    GateShown {
        missing: Vec<Step>,
    },
    /// The required steps left changed; empty once the gate passes.
    GateChanged {
        missing: Vec<Step>,
    },
    StepAttempted {
        step: Step,
        outcome: Outcome,
    },
    /// The user acted on the gate or passed it, having seen the telemetry toggle, which shows
    /// `telemetry`. Carried along because the toggle's own settings write may still be in flight.
    Consent {
        telemetry: bool,
    },
}

#[derive(Debug, Clone, Copy)]
pub enum Via {
    Close,
    Quit,
}

struct Gate {
    shown_at: Instant,
    missing: Vec<Step>,
}

static GATE: Mutex<Option<Gate>> = Mutex::new(None);

fn parse(body: &str) -> Option<Message> {
    let json = body.strip_prefix(IPC_PREFIX)?;
    match serde_json::from_str(json) {
        Ok(message) => Some(message),
        Err(err) => {
            warn!(%err, "Ignoring malformed onboarding message");
            None
        },
    }
}

fn steps(missing: &[Step]) -> Value {
    json!(missing.iter().map(|step| step.as_str()).collect::<Vec<_>>())
}

/// Handles an onboarding message from the dashboard. Returns `false` when `body` is not one, so
/// the caller can pass it on.
pub fn handle_ipc(body: &str) -> bool {
    if !body.starts_with(IPC_PREFIX) {
        return false;
    }
    let Some(message) = parse(body) else { return true };
    let Ok(mut gate) = GATE.lock() else { return true };

    match message {
        Message::GateShown { missing } => {
            fig_telemetry::track_with_props("onboarding_gate_shown", json!({ "missing": steps(&missing) }));
            *gate = Some(Gate {
                shown_at: Instant::now(),
                missing,
            });
        },
        Message::GateChanged { missing } => {
            if missing.is_empty() {
                *gate = None;
            } else if let Some(gate) = gate.as_mut() {
                gate.missing = missing;
            }
        },
        Message::StepAttempted { step, outcome } => {
            fig_telemetry::track_with_props(
                "onboarding_step_attempted",
                json!({ "step": step.as_str(), "outcome": outcome.as_str() }),
            );
        },
        // Turning the toggle off purges the held events, so the hold must not end first.
        Message::Consent { telemetry } => {
            if telemetry {
                fig_telemetry::release_consent();
            }
        },
    }
    true
}

/// Call when the dashboard closes or the app quits. If the gate was still unfinished, records
/// which steps were left, after ending the telemetry hold when the gate was on screen long
/// enough for the user to have seen its toggle.
pub fn gate_closed(via: Via) {
    let Some(gate) = GATE.lock().ok().and_then(|mut gate| gate.take()) else {
        return;
    };
    if gate.missing.is_empty() {
        return;
    }

    let visible = gate.shown_at.elapsed();
    if visible >= MIN_VISIBLE {
        fig_telemetry::release_consent();
    }

    let props = json!({
        "missing": steps(&gate.missing),
        "seconds_visible": visible.as_secs(),
        "via": match via {
            Via::Close => "close",
            Via::Quit => "quit",
        },
    });
    match via {
        Via::Close => fig_telemetry::track_with_props("onboarding_gate_closed", props),
        // The process is about to exit and would drop a spawned send.
        Via::Quit => fig_telemetry::track_before_exit("onboarding_gate_closed", props, QUIT_SEND_TIMEOUT),
    }
}

/// Setup steps still missing, for the daily heartbeat: shows who never finishes setup, once the
/// telemetry hold has ended. Same checks as the gate's required rows.
pub async fn heartbeat_props() -> Value {
    let mut missing = Vec::new();

    #[cfg(target_os = "macos")]
    if !macos_utils::accessibility::accessibility_is_enabled() {
        missing.push(Step::Accessibility);
    }

    if !shell_integration_installed().await {
        missing.push(Step::ShellIntegration);
    }

    json!({ "setup_missing": steps(&missing) })
}

/// Mirrors the dashboard's shell integration status: every integration of every shell is in place.
async fn shell_integration_installed() -> bool {
    use fig_integrations::shell::ShellExt;

    let env = fig_os_shim::Env::new();
    for shell in fig_util::Shell::all() {
        let Ok(integrations) = shell.get_shell_integrations(&env) else {
            return false;
        };
        for integration in integrations {
            if integration.is_installed().await.is_err() {
                return false;
            }
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_each_message() {
        assert_eq!(
            parse(r#"__ec_onboarding__{"type":"gate_shown","missing":["accessibility","shellIntegration"]}"#),
            Some(Message::GateShown {
                missing: vec![Step::Accessibility, Step::ShellIntegration]
            })
        );
        assert_eq!(
            parse(r#"__ec_onboarding__{"type":"gate_changed","missing":[]}"#),
            Some(Message::GateChanged { missing: vec![] })
        );
        assert_eq!(
            parse(r#"__ec_onboarding__{"type":"step_attempted","step":"inputMethod","outcome":"install_error"}"#),
            Some(Message::StepAttempted {
                step: Step::InputMethod,
                outcome: Outcome::InstallError
            })
        );
        assert_eq!(
            parse(r#"__ec_onboarding__{"type":"consent","telemetry":false}"#),
            Some(Message::Consent { telemetry: false })
        );
    }

    #[test]
    fn rejects_anything_outside_the_fixed_shapes() {
        assert_eq!(parse(r#"{"type":"consent","telemetry":true}"#), None);
        assert_eq!(parse(r#"__ec_onboarding__{"type":"consent"}"#), None);
        assert_eq!(parse(r#"__ec_onboarding__{"type":"something_else"}"#), None);
        assert_eq!(
            parse(r#"__ec_onboarding__{"type":"gate_shown","missing":["git status"]}"#),
            None
        );
        assert_eq!(
            parse(r#"__ec_onboarding__{"type":"step_attempted","step":"accessibility","outcome":"/Users/me"}"#),
            None
        );
        assert_eq!(parse("__ec_onboarding__not json"), None);
    }

    #[test]
    fn other_messages_are_left_to_the_caller() {
        assert!(!handle_ipc("__ec_close_window__"));
        assert!(!handle_ipc(r#"{"id":1}"#));
    }

    #[test]
    fn steps_are_reported_in_snake_case() {
        assert_eq!(
            steps(&[Step::Accessibility, Step::ShellIntegration, Step::InputMethod]),
            json!(["accessibility", "shell_integration", "input_method"])
        );
    }
}
