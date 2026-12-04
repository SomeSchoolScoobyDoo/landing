import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/legacy-homepage.html" },
      ],
    };
  },
};
export default nextConfig;
