/** @type {import('next').NextConfig} */

const nextConfig = {
  // output: "export",
  basePath: "/WiDS",
  reactStrictMode: true,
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
