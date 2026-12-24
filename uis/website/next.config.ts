import type { NextConfig } from "next";

// Only the identity API is proxied. NEXT_PUBLIC_API_URL belongs to the separate
// candidate-records API and must never receive a TrackFlow bearer token.
const legacyAuthApiUrl = process.env.NEXT_PUBLIC_AUTH_API_URL?.trim();
const apiProxyTarget = (
  process.env.API_PROXY_TARGET?.trim() ||
  (legacyAuthApiUrl && legacyAuthApiUrl !== "/backend" ? legacyAuthApiUrl : "http://127.0.0.1:8000")
).replace(/\/+$/, "");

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
    NEXT_PUBLIC_AUTH_API_URL: "/backend",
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
