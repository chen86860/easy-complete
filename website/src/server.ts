import handler from "@tanstack/react-start/server-entry";

interface Env {
  SITE_ORIGIN?: string;
}

/**
 * `lastmod` must reflect the last real content change for the URL — Google
 * ignores the signal entirely once it looks unreliable, so bump a date only
 * when that page's copy actually changes.
 */
const INDEXABLE_ROUTES = [
  { path: "/", lastmod: "2026-11-29" },
  { path: "/docs", lastmod: "2026-11-29" },
  { path: "/install", lastmod: "2026-11-29" },
  { path: "/terminals/ghostty", lastmod: "2026-11-29" },
  { path: "/fig-alternative", lastmod: "2026-11-29" },
  { path: "/troubleshooting", lastmod: "2026-11-29" },
  { path: "/privacy-policy", lastmod: "2026-08-02" },
  // Simplified Chinese: only the pages that are actually translated.
  { path: "/zh", lastmod: "2026-11-29" },
  { path: "/zh/docs", lastmod: "2026-11-29" },
  { path: "/zh/install", lastmod: "2026-11-29" },
  { path: "/zh/fig-alternative", lastmod: "2026-11-29" },
  { path: "/zh/troubleshooting", lastmod: "2026-11-29" },
  { path: "/zh/terminals/ghostty", lastmod: "2026-11-29" },
] as const;

const INDEXABLE_PATHS = INDEXABLE_ROUTES.map((route) => route.path);

function siteOrigin(request: Request, env: Env): string {
  const configuredOrigin = env.SITE_ORIGIN?.trim().replace(/\/$/, "");
  return configuredOrigin || new URL(request.url).origin;
}

/**
 * Collapse trailing-slash and case variants onto the canonical route with a
 * permanent redirect, so crawlers consolidate them instead of treating each
 * variant as its own URL.
 */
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
      301
    );
  }

  const trimmed = pathname.replace(/\/+$/, "") || "/";
  const canonical =
    INDEXABLE_PATHS.find(
      (route) => route.toLowerCase() === trimmed.toLowerCase()
    ) ?? trimmed;

  if (canonical === pathname) {
    return undefined;
  }

  return Response.redirect(`${origin}${canonical}${url.search}`, 301);
}

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

function textResponse(body: string, contentType: string): Response {
  return new Response(body, {
    headers: {
      "Cache-Control": "public, max-age=3600",
      "Content-Type": contentType,
      ...SECURITY_HEADERS,
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = siteOrigin(request, env);

    const redirect = canonicalRedirect(url, origin);
    if (redirect) {
      return redirect;
    }

    if (url.pathname === "/robots.txt") {
      return textResponse(
        [
          "User-agent: *",
          "Allow: /",
          // Cloudflare AI Labyrinth serves generated decoy pages under this
          // path; keep them out of the crawl queue.
          "Disallow: /cdn-cgi/content",
          "",
          `Sitemap: ${origin}/sitemap.xml`,
          "",
        ].join("\n"),
        "text/plain; charset=utf-8"
      );
    }

    if (url.pathname === "/sitemap.xml") {
      const urls = INDEXABLE_ROUTES.flatMap((route) => [
        "  <url>",
        `    <loc>${origin}${route.path}</loc>`,
        `    <lastmod>${route.lastmod}</lastmod>`,
        "  </url>",
      ]);

      return textResponse(
        [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls,
          "</urlset>",
          "",
        ].join("\n"),
        "application/xml; charset=utf-8"
      );
    }

    const response = await handler.fetch(request);

    if (!response.headers.get("Content-Type")?.includes("text/html")) {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.set(
      "Cache-Control",
      response.ok ? "public, max-age=300" : "no-store"
    );
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      headers.set(name, value);
    }

    const body = (await response.text()).replaceAll("__SITE_ORIGIN__", origin);

    return new Response(body, {
      headers,
      status: response.status,
      statusText: response.statusText,
    });
  },
};
