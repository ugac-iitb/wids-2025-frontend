/** @type {import('next').NextConfig} */

const nextConfig = {
  // output: "export",
  basePath: "/WiDS",
  reactStrictMode: true,
  env: {
    DATE: process.env.DATE || process.env.NEXT_PUBLIC_DATE || "05,12,2026",
    TIME_IST: process.env.TIME_IST || process.env.NEXT_PUBLIC_TIME_IST || "23,59",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "drive.google.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "docs.google.com",
      },
    ],
  },
};

module.exports = nextConfig;
