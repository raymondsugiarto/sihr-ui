import path from "node:path";
import type { NextConfig } from "next";

// Optional sub-path (build-time); the landing page is normally served at the domain root.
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
