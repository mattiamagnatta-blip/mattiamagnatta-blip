import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // This app lives inside another repo that has its own lockfile.
    root: process.cwd(),
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
