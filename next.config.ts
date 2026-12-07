import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // phone testing over Wi-Fi: dev blocks JS from other origins otherwise, so the page never hydrates
  allowedDevOrigins: ["192.168.0.107", "192.168.*.*"],
  agentRules: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
