import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

/** `apps/web` — this config file lives here */
const webAppDir = path.dirname(fileURLToPath(import.meta.url));
/** Monorepo root (pnpm workspace). Explicit root silences multi-lockfile Turbopack warnings. */
const monorepoRoot = path.resolve(webAppDir, "../..");

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    root: monorepoRoot,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
