import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lesstof en foto's worden op runtime van schijf gelezen: meenemen in de deploy.
  outputFileTracingIncludes: {
    "/**": ["./data/*.json", "./data/study/**/*.json", "./raw-notes/photos/**/*"],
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
