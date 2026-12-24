import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads its WASM files from disk, so it must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
