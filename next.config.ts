import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads its WASM files from disk, so it must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    // The full package also brings WebGPU support, which doubles the download.
    resolveAlias: { "onnxruntime-web": "onnxruntime-web/wasm" },
  },
};

export default nextConfig;
