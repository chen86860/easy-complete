import handler from "@tanstack/react-start/server-entry";
import { SITE_ORIGIN } from "./seo.tsx";

interface Env {
  SITE_ORIGIN?: string;
}

const INDEXABLE_PATHS = [
  "/",
  "/docs",
  "/install",
  "/terminals/ghostty",
  "/fig-alternative",
  "/troubleshooting",
  "/privacy-policy",
  "/zh",
  "/zh/docs",
  "/zh/install",
  "/zh/fig-alternative",
  "/zh/troubleshooting",
  "/zh/terminals/ghostty",
] as const;

function siteOrigin(request: Request, env: Env): string {
  const configuredOrigin = env.SITE_ORIGIN?.trim().replace(/\/$/, "");
  return configuredOrigin || new URL(request.url).origin || SITE_ORIGIN;
}

/** Retired URLs kept alive with a permanent redirect so link equity carries. */
const MOVED_ROUTES: Record<string, string> = {
  "/privacy": "/privacy-policy",
  "/terminals/otty": "/docs#terminals",
  "/terminals/kitty": "/docs#terminals",
  "/terminals/wezterm": "/docs#terminals",
  "/terminals/alacritty": "/docs#terminals",
  "/terminals/zed": "/docs#terminals",
  "/terminals/iterm2": "/docs#terminals",
};

/**
 * Collapse trailing-slash and case variants onto the canonical route with a
 * permanent redirect, so crawlers consolidate them instead of treating each
 * variant as its own URL.
 */
function canonicalRedirect(url: URL, origin: string): Response | undefined {
  const pathname = url.pathname;

  if (pathname === "/" || pathname.startsWith("/assets/")) {
    return undefined;
  }

  const moved = MOVED_ROUTES[pathname.replace(/\/+$/, "").toLowerCase()];
  if (moved) {
    const hashIndex = moved.indexOf("#");
    const targetPath = hashIndex >= 0 ? moved.slice(0, hashIndex) : moved;
    const targetHash = hashIndex >= 0 ? moved.slice(hashIndex) : "";
    return Response.redirect(
      `${origin}${targetPath}${url.search}${targetHash}`,
      301,
    );
  }

  const trimmed = pathname.replace(/\/+$/, "") || "/";
  const canonical =
    INDEXABLE_PATHS.find(
      (route) => route.toLowerCase() === trimmed.toLowerCase(),
    ) ?? trimmed;

  if (canonical === pathname) {
    return undefined;
  }

  return Response.redirect(`${origin}${canonical}${url.search}`, 301);
}

// X-Frame-Options and Referrer-Policy are already set at the Cloudflare zone
// level; setting them again here produced duplicate response headers.
const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = siteOrigin(request, env);

    const redirect = canonicalRedirect(url, origin);
    if (redirect) {
      return redirect;
    }

    const response = await handler.fetch(request);

    if (!response.headers.get("Content-Type")?.includes("text/html")) {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.set(
      "Cache-Control",
      response.ok ? "public, max-age=300" : "no-store",
    );
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      headers.set(name, value);
    }

    return new Response(response.body, {
      headers,
      status: response.status,
      statusText: response.statusText,
    });
  },
};
