import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com", // Google 头像
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com", // GitHub 头像
      },
    ],
  },
};

export default nextConfig;
