use std::borrow::Cow;
use std::future::Future;
use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering};

use fig_os_shim::Context;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tao::dpi::{Position, Size};
use tao::window::Icon;
use tracing::{Instrument, debug, debug_span, error};
use wry::http::header::{ACCESS_CONTROL_ALLOW_ORIGIN, CONTENT_TYPE, ORIGIN};
use wry::http::status::StatusCode;
use wry::http::{HeaderValue, Request as HttpRequest, Response as HttpResponse};
use wry::{RequestAsyncResponder, WebViewId};

use crate::protocol::resource::RESOURCE_SCHEME;
use crate::webview::WindowId;
use crate::webview::window_id::WindowIdProvider;

/// Checks whether a WebView `Origin` header belongs to a trusted local surface.
///
/// WKWebView may send `"null"` as the opaque origin for custom URL schemes such as
/// `ecresource://localhost`. Remote origins are rejected.
pub(crate) fn is_allowed_local_origin(origin: &str) -> bool {
    if origin == "null" {
        return true;
    }
    let Ok(url) = url::Url::parse(origin) else {
        return false;
    };
    if !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
        || (url.path() != "" && url.path() != "/")
    {
        return false;
    }
    match url.scheme() {
        s if s == RESOURCE_SCHEME => url.host_str() == Some("localhost") && url.port().is_none(),
        "http" => matches!(url.host_str(), Some("localhost" | "127.0.0.1")),
        _ => false,
    }
}

/// Determines if the build is ran in debug mode
#[allow(dead_code)]
pub fn is_cargo_debug_build() -> bool {
    cfg!(debug_assertions) && !fig_settings::state::get_bool_or("developer.override-cargo-debug", false)
}

pub fn wrap_custom_protocol<F, Fut, W>(
    ctx: Arc<Context>,
    proto_name: &'static str,
    window_id: W,
    f: F,
) -> impl Fn(WebViewId<'_>, HttpRequest<Vec<u8>>, RequestAsyncResponder) + 'static
where
    F: Fn(Arc<Context>, HttpRequest<Vec<u8>>, WindowId) -> Fut + Send + Copy + 'static,
    Fut: Future<Output = anyhow::Result<HttpResponse<Cow<'static, [u8]>>>> + Send + 'static,
    W: WindowIdProvider + Copy + Send + Sync + 'static,
{
    move |_web_view_id: WebViewId<'_>, req: HttpRequest<Vec<u8>>, responder: RequestAsyncResponder| {
        let proto = proto_name;

        static ID_CTR: AtomicU64 = AtomicU64::new(0);
        let id = ID_CTR.fetch_add(1, Ordering::Relaxed);

        let span = debug_span!("custom-proto", %proto, %id);
        let _enter = span.enter();

        let ctx_clone = Arc::clone(&ctx);
        tokio::spawn(
            async move {
                debug!(uri =% req.uri(), "{proto_name} proto request");

                let accept_json = req
                    .headers()
                    .get("Accept")
                    .and_then(|accept| accept.to_str().ok())
                    .is_some_and(|accept| accept.split('/').next_back() == Some("json"));

                let allowed_origin = req
                    .headers()
                    .get(ORIGIN)
                    .and_then(|origin| origin.to_str().ok())
                    .filter(|origin| is_allowed_local_origin(origin))
                    .and_then(|origin| HeaderValue::from_str(origin).ok());

                let mut response = match f(ctx_clone, req, window_id.window_id()).in_current_span().await {
                    Ok(res) => res,
                    Err(err) => {
                        error!(%err, "Custom protocol failed");

                        let response = HttpResponse::builder().status(StatusCode::INTERNAL_SERVER_ERROR);
                        if accept_json {
                            response.header(CONTENT_TYPE, "application/json").body(
                                serde_json::to_vec(&json!({ "error": err.to_string() }))
                                    .map_or_else(|_| b"{}".as_ref().into(), Into::into),
                            )
                        } else {
                            response
                                .header(CONTENT_TYPE, "text/plain")
                                .body(err.to_string().into_bytes().into())
                        }
                        .unwrap()
                    },
                };

                response
                    .headers_mut()
                    .insert("X-Request-Id", HeaderValue::from_str(&id.to_string()).unwrap());

                if let Some(origin) = allowed_origin {
                    response.headers_mut().insert(ACCESS_CONTROL_ALLOW_ORIGIN, origin);
                }

                debug!(status = %response.status(), "Custom proto response");

                responder.respond(response);
            }
            .in_current_span(),
        );
    }
}

pub fn icon() -> Icon {
    load_from_memory()
}

fn load_from_memory() -> Icon {
    let (icon_rgba, icon_width, icon_height) = {
        let image = image::load_from_memory(include_bytes!("../icons/icon.png"))
            .expect("Failed to open icon path")
            .into_rgba8();
        let (width, height) = image.dimensions();
        let rgba = image.into_raw();
        (rgba, width, height)
    };
    Icon::from_rgba(icon_rgba, icon_width, icon_height).expect("Failed to open icon")
}

/// A logical rect, where the origin point is the top left corner.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Rect {
    pub position: Position,
    pub size: Size,
}

#[allow(dead_code)]
impl Rect {
    pub fn left(&self, scale_factor: f64) -> f64 {
        self.position.to_logical::<f64>(scale_factor).x
    }

    pub fn right(&self, scale_factor: f64) -> f64 {
        self.position.to_logical::<f64>(scale_factor).x + self.size.to_logical::<f64>(scale_factor).width
    }

    pub fn top(&self, scale_factor: f64) -> f64 {
        self.position.to_logical::<f64>(scale_factor).y
    }

    pub fn bottom(&self, scale_factor: f64) -> f64 {
        self.position.to_logical::<f64>(scale_factor).y + self.size.to_logical::<f64>(scale_factor).height
    }

    pub fn contains(&self, point: Position, scale_factor: f64) -> bool {
        let point = point.to_logical::<f64>(scale_factor);

        let rect_position = self.position.to_logical::<f64>(scale_factor);
        let rect_size = self.size.to_logical::<f64>(scale_factor);

        let contains_x = point.x >= rect_position.x && point.x <= rect_position.x + rect_size.width;
        let contains_y = point.y >= rect_position.y && point.y <= rect_position.y + rect_size.height;

        contains_x && contains_y
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_icon() {
        icon();
    }

    #[test]
    fn test_is_allowed_local_origin() {
        assert!(is_allowed_local_origin("ecresource://localhost"));
        assert!(is_allowed_local_origin("http://localhost:3124"));
        assert!(is_allowed_local_origin("http://127.0.0.1:3125"));
        assert!(is_allowed_local_origin("null"));

        assert!(!is_allowed_local_origin("https://evil.com"));
        assert!(!is_allowed_local_origin("https://evillocalhost"));
        assert!(!is_allowed_local_origin("http://attacker.localhost"));
        assert!(!is_allowed_local_origin("https://localhost:3124"));
        assert!(!is_allowed_local_origin("ecresource://localhost:8080"));
        assert!(!is_allowed_local_origin("file:///etc/passwd"));
    }
}
