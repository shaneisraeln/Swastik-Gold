import type { NextConfig } from "next";

// Photos uploaded in the admin are served from Supabase Storage.
const supabase = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
  } catch {
    return null;
  }
})();

// NO_INDEX=1 keeps a demo or staging copy out of search engines. Remove it for the real launch.
const noIndex = process.env.NO_INDEX === "1";

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    return noIndex ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : [];
  },
  partialPrefetching: true,
  images: {
    // Owner uploads one original; Next serves resized AVIF/WebP automatically (PRD §10).
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabase
      ? [
          {
            protocol: supabase.protocol === "http:" ? "http" : "https",
            hostname: supabase.hostname,
            port: supabase.port,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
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
