import path from "node:path";
import type { NextConfig } from "next";

// Served under a sub-path on the shared domain (e.g. /merchant). Build-time; empty in dev.
const basePath = process.env.NEXT_BASE_PATH ?? "";
const monorepoRoot = path.join(import.meta.dirname, "../..");

const nextConfig: NextConfig = {
  output: "standalone",
  basePath,
  reactStrictMode: true,
  transpilePackages: ["@hr/ui", "@hr/core"],
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  poweredByHeader: false,
  images: { unoptimized: true },
};

export default nextConfig;
