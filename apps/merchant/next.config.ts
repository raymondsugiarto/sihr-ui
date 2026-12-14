import path from "node:path";
import type { NextConfig } from "next";

const apiTarget = process.env.API_PROXY_TARGET ?? "http://localhost:8080";
// Served under a sub-path on the shared domain (e.g. /merchant). Build-time; empty in dev.
const basePath = process.env.NEXT_BASE_PATH ?? "";
const monorepoRoot = path.join(import.meta.dirname, "../..");

const nextConfig: NextConfig = {
  output: "standalone",
  basePath,
  reactStrictMode: true,
  transpilePackages: ["@hr/ui", "@hr/api", "@hr/core"],
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  poweredByHeader: false,
  // Dev only: same-origin /api/v1 is proxied to the Go backend. In production a reverse proxy
  // routes /api to the backend (or NEXT_PUBLIC_API_BASE_URL points at it directly).
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    return [{ source: "/api/:path*", destination: `${apiTarget}/api/:path*`, basePath: false }];
  },
};

export default nextConfig;
