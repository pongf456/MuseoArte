import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // drizzle-orm registra el transporte TCP de Node como efecto secundario;
  // debe ejecutarse con require nativo para no perderlo en el bundle.
  serverExternalPackages: ["drizzle-orm"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
