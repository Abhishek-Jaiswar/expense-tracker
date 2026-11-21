import type { NextConfig } from "next";

// Where the FastAPI backend lives, from the Next.js *server's* point of view.
//  - `pnpm dev` on your machine: http://localhost:8000 (default)
//  - docker compose (dev):       http://backend:8000 (set via API_INTERNAL_URL)
//  - production:                 nginx routes /api/* to the backend before
//                                requests ever reach Next.js, so this rewrite is unused.
const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // Emit a self-contained server in .next/standalone for a small Docker image.
  output: "standalone",
  // Don't advertise the framework in response headers.
  poweredByHeader: false,

  // --- defaults from the Next.js 16 template ---
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // Browser calls /api/v1/... on the same origin; Next forwards them to FastAPI.
  // Same-origin = the httpOnly auth cookie flows automatically, no CORS needed.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_INTERNAL_URL}/api/:path*` }];
  },
};

export default nextConfig;
