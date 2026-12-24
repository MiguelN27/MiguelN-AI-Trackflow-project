import type { NextConfig } from "next";

// Keep the API address server-side: preview ports and forwarded hosts must not
// turn an internal API request into a cross-origin browser request.
const legacyApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
const apiProxyTarget = (
  process.env.API_PROXY_TARGET?.trim() ||
  (legacyApiUrl && legacyApiUrl !== "/backend" ? legacyApiUrl : "http://127.0.0.1:8000")
).replace(/\/+$/, "");
const telemetryEndpoint = process.env.NEXT_PUBLIC_TELEMETRY_ENDPOINT?.trim() ?? "";

// Sent with every page (OWASP Top 10 audit, SEC-09): no MIME sniffing, no framing by other
// sites (clickjacking), no full URLs in the Referer, no camera/microphone/location. HSTS and
// TLS come from the reverse proxy (deploy/caddy/Caddyfile).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  // No "X-Powered-By: Next.js" banner.
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_API_URL: "/backend",
    NEXT_PUBLIC_TELEMETRY_ENDPOINT:
      telemetryEndpoint === `${apiProxyTarget}/telemetry/events` ? "/backend/telemetry/events" : telemetryEndpoint,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: `${apiProxyTarget}/:path*`,
      },
    ];
  },
};

export default nextConfig;
