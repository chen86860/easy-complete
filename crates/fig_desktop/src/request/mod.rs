mod figterm;
mod notifications;
mod onboarding;
mod process;
mod properties;
mod window;

use std::marker::PhantomData;
use std::sync::Arc;

use fig_desktop_api::handler::{ClientOriginatedSubMessage, Wrapped};
use fig_desktop_api::kv::{DashKVStore, KVStore};
#[allow(unused_imports)]
pub use fig_desktop_api::requests::{Error, RequestResult, RequestResultImpl};
use fig_os_shim::{ContextArcProvider, ContextProvider};
use fig_proto::fig::server_originated_message::Submessage as ServerOriginatedSubMessage;
use fig_proto::fig::{
    CheckForUpdatesRequest, CheckForUpdatesResponse, ClientOriginatedMessage, DragWindowRequest, InsertTextRequest,
    NotificationRequest, OnboardingRequest, PositionWindowRequest, RunProcessRequest, ServerOriginatedMessage,
    UpdateApplicationPropertiesRequest, WindowFocusRequest,
};
use fig_remote_ipc::figterm::FigtermState;
use fig_settings::{Settings, SettingsProvider, State, StateProvider};
use tracing::{trace, warn};

use crate::event::{EmitEventName, Event, WindowEvent};
use crate::webview::WindowId;
use crate::webview::notification::WebviewNotificationsState;
use crate::{AUTOCOMPLETE_ID, DASHBOARD_ID, EventLoopProxy, InterceptState};

/// Enforces per-window least-privilege boundaries on WebView API requests.
pub fn validate_window_request(window_id: &WindowId, message: &ClientOriginatedMessage) -> Result<(), String> {
    let Some(submessage) = message.submessage.as_ref() else {
        return Ok(());
    };

    let allowed = match submessage {
        // Unused / retired high-risk primitives are denied for every WebView.
        ClientOriginatedSubMessage::WriteFileRequest(_)
        | ClientOriginatedSubMessage::CreateDirectoryRequest(_)
        | ClientOriginatedSubMessage::HistoryQueryRequest(_) => false,

        // Shared safe requests across both Dashboard and Autocomplete.
        ClientOriginatedSubMessage::GetSettingsPropertyRequest(_)
        | ClientOriginatedSubMessage::UpdateSettingsPropertyRequest(_)
        | ClientOriginatedSubMessage::GetLocalStateRequest(_)
        | ClientOriginatedSubMessage::NotificationRequest(_)
        | ClientOriginatedSubMessage::PositionWindowRequest(_)
        | ClientOriginatedSubMessage::WindowFocusRequest(_)
        | ClientOriginatedSubMessage::DragWindowRequest(_)
        | ClientOriginatedSubMessage::PingRequest(_)
        | ClientOriginatedSubMessage::GetPlatformInfoRequest(_) => true,

        // Dashboard-only capabilities.
        ClientOriginatedSubMessage::UpdateLocalStateRequest(_)
        | ClientOriginatedSubMessage::OnboardingRequest(_)
        | ClientOriginatedSubMessage::InstallRequest(_)
        | ClientOriginatedSubMessage::OpenInExternalApplicationRequest(_)
        | ClientOriginatedSubMessage::UpdateApplicationRequest(_)
        | ClientOriginatedSubMessage::CheckForUpdatesRequest(_) => *window_id == DASHBOARD_ID,

        // Autocomplete-only capabilities (completion generators, terminal insertion, read-only fs, dev spec log).
        ClientOriginatedSubMessage::InsertTextRequest(_)
        | ClientOriginatedSubMessage::RunProcessRequest(_)
        | ClientOriginatedSubMessage::UpdateApplicationPropertiesRequest(_)
        | ClientOriginatedSubMessage::ReadFileRequest(_)
        | ClientOriginatedSubMessage::AppendToFileRequest(_)
        | ClientOriginatedSubMessage::ContentsOfDirectoryRequest(_)
        | ClientOriginatedSubMessage::DestinationOfSymbolicLinkRequest(_) => *window_id == AUTOCOMPLETE_ID,
    };

    if allowed {
        Ok(())
    } else {
        warn!(%window_id, "Denied disallowed WebView API request");
        Err(format!("Request is not permitted for window '{window_id}'"))
    }
}

pub struct Context<'a> {
    pub figterm_state: &'a FigtermState,
    pub intercept_state: &'a InterceptState,
    pub notifications_state: &'a WebviewNotificationsState,
    pub proxy: &'a EventLoopProxy,
    pub window_id: &'a WindowId,
    pub dash_kv_store: &'a DashKVStore,
    pub settings: &'a Settings,
    pub state: &'a State,
    pub ctx: Arc<fig_os_shim::Context>,
}

impl KVStore for Context<'_> {
    fn set_raw(&self, key: impl Into<Vec<u8>>, value: impl Into<Vec<u8>>) {
        self.dash_kv_store.set_raw(key, value);
    }

    fn get_raw(&self, key: impl AsRef<[u8]>) -> Option<Vec<u8>> {
        self.dash_kv_store.get_raw(key)
    }
}

impl SettingsProvider for Context<'_> {
    fn settings(&self) -> &Settings {
        self.settings
    }
}

impl StateProvider for Context<'_> {
    fn state(&self) -> &State {
        self.state
    }
}

impl ContextProvider for Context<'_> {
    fn context(&self) -> &fig_os_shim::Context {
        &self.ctx
    }
}

impl ContextArcProvider for Context<'_> {
    fn context_arc(&self) -> Arc<fig_os_shim::Context> {
        Arc::clone(&self.ctx)
    }
}

#[derive(Default)]
pub struct EventHandler<'a> {
    _lifetime: PhantomData<&'a ()>,
}

#[async_trait::async_trait]
impl<'a> fig_desktop_api::handler::EventHandler for EventHandler<'a> {
    type Ctx = Context<'a>;

    async fn notification(&self, request: Wrapped<Self::Ctx, NotificationRequest>) -> RequestResult {
        notifications::handle_request(
            request.request,
            request.context.window_id.clone(),
            request.message_id,
            request.context.notifications_state,
        )
        .await
    }

    async fn insert_text(&self, request: Wrapped<Self::Ctx, InsertTextRequest>) -> RequestResult {
        figterm::insert_text(request.request, request.context.figterm_state).await
    }

    async fn position_window(&self, request: Wrapped<Self::Ctx, PositionWindowRequest>) -> RequestResult {
        window::position_window(
            request.request,
            request.context.window_id.clone(),
            request.context.figterm_state,
            request.context.proxy,
        )
        .await
    }

    async fn window_focus(&self, request: Wrapped<Self::Ctx, WindowFocusRequest>) -> RequestResult {
        window::focus(
            request.request,
            request.context.window_id.clone(),
            request.context.proxy,
        )
        .await
    }

    async fn drag_window(&self, request: Wrapped<Self::Ctx, DragWindowRequest>) -> RequestResult {
        window::drag(
            request.request,
            request.context.window_id.clone(),
            request.context.proxy,
        )
        .await
    }

    async fn onboarding(&self, request: Wrapped<Self::Ctx, OnboardingRequest>) -> RequestResult {
        onboarding::onboarding(request.request, &request.context).await
    }

    async fn run_process(&self, request: Wrapped<Self::Ctx, RunProcessRequest>) -> RequestResult {
        process::run(request.request, request.context.figterm_state).await
    }

    async fn update_application_properties(
        &self,
        request: Wrapped<Self::Ctx, UpdateApplicationPropertiesRequest>,
    ) -> RequestResult {
        properties::update(
            request.request,
            request.context.figterm_state,
            request.context.intercept_state,
        )
    }

    async fn check_for_updates(&self, _request: Wrapped<Self::Ctx, CheckForUpdatesRequest>) -> RequestResult {
        let triggered = crate::update::check_for_update(true, false).await;
        Ok(Box::new(ServerOriginatedSubMessage::CheckForUpdatesResponse(
            CheckForUpdatesResponse {
                is_update_available: Some(triggered),
                version: None,
            },
        )))
    }
}

#[allow(clippy::too_many_arguments)]
pub async fn api_request(
    window_id: WindowId,
    message: fig_desktop_api::error::Result<ClientOriginatedMessage>,
    figterm_state: &FigtermState,
    intercept_state: &InterceptState,
    notifications_state: &WebviewNotificationsState,
    proxy: &EventLoopProxy,
    dash_kv_store: &DashKVStore,
) {
    let response = match message {
        Ok(request) => {
            let id = request.id;
            trace!(?request, %window_id, "Received request");
            let is_clear_help_cache = matches!(
                request.submessage,
                Some(ClientOriginatedSubMessage::UpdateSettingsPropertyRequest(ref req))
                    if req.key.as_deref() == Some("autocomplete.helpFallback.clearCache")
            );
            if let Err(err) = validate_window_request(&window_id, &request) {
                ServerOriginatedMessage {
                    id,
                    submessage: Some(ServerOriginatedSubMessage::Error(err)),
                }
            } else {
                match fig_desktop_api::handler::api_request(
                    EventHandler::default(),
                    Context {
                        figterm_state,
                        intercept_state,
                        notifications_state,
                        proxy,
                        window_id: &window_id,
                        dash_kv_store,
                        settings: &Settings::new(),
                        state: &State::new(),
                        ctx: fig_os_shim::Context::new(),
                    },
                    request,
                )
                .await
                {
                    Ok(response) => {
                        if is_clear_help_cache {
                            let _ = proxy.send_event(Event::WindowEvent {
                                window_id: AUTOCOMPLETE_ID,
                                window_event: WindowEvent::Event {
                                    event_name: "clear-cache".into(),
                                    payload: Some("[]".into()),
                                },
                            });
                        }
                        response
                    },
                    Err(err) => {
                        warn!(?err, ?id, "Error handling request");
                        ServerOriginatedMessage {
                            id,
                            submessage: Some(ServerOriginatedSubMessage::Error(err.to_string())),
                        }
                    },
                }
            }
        },
        Err(err) => {
            warn!(?err, "Error decoding message");
            ServerOriginatedMessage {
                id: None,
                submessage: Some(ServerOriginatedSubMessage::Error(err.to_string())),
            }
        },
    };

    proxy
        .send_event(Event::WindowEvent {
            window_id,
            window_event: WindowEvent::Emit {
                event_name: match response.id {
                    Some(_) => EmitEventName::ProtoMessageReceived,
                    None => EmitEventName::GlobalErrorOccurred,
                },
                payload: fig_desktop_api::handler::response_to_b64(response).into(),
            },
        })
        .unwrap();
}

#[cfg(test)]
mod tests {
    use fig_proto::fig::{
        CreateDirectoryRequest, HistoryQueryRequest, InstallRequest, OpenInExternalApplicationRequest, WriteFileRequest,
    };

    use super::*;

    fn msg(submessage: ClientOriginatedSubMessage) -> ClientOriginatedMessage {
        ClientOriginatedMessage {
            id: Some(1),
            submessage: Some(submessage),
        }
    }

    #[test]
    fn denies_write_file_mkdir_and_history_query_for_all_windows() {
        for window in [&AUTOCOMPLETE_ID, &DASHBOARD_ID] {
            assert!(
                validate_window_request(
                    window,
                    &msg(ClientOriginatedSubMessage::WriteFileRequest(WriteFileRequest::default()))
                )
                .is_err()
            );
            assert!(
                validate_window_request(
                    window,
                    &msg(ClientOriginatedSubMessage::CreateDirectoryRequest(
                        CreateDirectoryRequest::default()
                    ))
                )
                .is_err()
            );
            assert!(
                validate_window_request(
                    window,
                    &msg(ClientOriginatedSubMessage::HistoryQueryRequest(
                        HistoryQueryRequest::default()
                    ))
                )
                .is_err()
            );
        }
    }

    #[test]
    fn enforces_per_window_capability_boundaries() {
        assert!(
            validate_window_request(
                &DASHBOARD_ID,
                &msg(ClientOriginatedSubMessage::RunProcessRequest(
                    RunProcessRequest::default()
                ))
            )
            .is_err()
        );
        assert!(
            validate_window_request(
                &AUTOCOMPLETE_ID,
                &msg(ClientOriginatedSubMessage::RunProcessRequest(
                    RunProcessRequest::default()
                ))
            )
            .is_ok()
        );

        assert!(
            validate_window_request(
                &AUTOCOMPLETE_ID,
                &msg(ClientOriginatedSubMessage::InstallRequest(InstallRequest::default()))
            )
            .is_err()
        );
        assert!(
            validate_window_request(
                &DASHBOARD_ID,
                &msg(ClientOriginatedSubMessage::InstallRequest(InstallRequest::default()))
            )
            .is_ok()
        );

        assert!(
            validate_window_request(
                &AUTOCOMPLETE_ID,
                &msg(ClientOriginatedSubMessage::OpenInExternalApplicationRequest(
                    OpenInExternalApplicationRequest::default()
                ))
            )
            .is_err()
        );
        assert!(
            validate_window_request(
                &DASHBOARD_ID,
                &msg(ClientOriginatedSubMessage::OpenInExternalApplicationRequest(
                    OpenInExternalApplicationRequest::default()
                ))
            )
            .is_ok()
        );
    }
}
