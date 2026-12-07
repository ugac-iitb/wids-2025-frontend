/** @type {import('next').NextConfig} */

const nextConfig = {
  // output: "export",
  basePath: "/WiDS",
  reactStrictMode: true,
  env: {
    DATE_MENTEE: process.env.DATE_MENTEE || process.env.NEXT_PUBLIC_DATE_MENTEE || process.env.DATE || "05,12,2026",
    TIME_IST_MENTEE: process.env.TIME_IST_MENTEE || process.env.NEXT_PUBLIC_TIME_IST_MENTEE || process.env.TIME_IST || "23,59",
    DATE_SOP_RANKING: process.env.DATE_SOP_RANKING || process.env.NEXT_PUBLIC_DATE_SOP_RANKING || "07,12,2026",
    TIME_IST_SOP_RANKNIG:
      process.env.TIME_IST_SOP_RANKNIG ||
      process.env.TIME_IST_SOP_RANKING ||
      process.env.NEXT_PUBLIC_TIME_IST_SOP_RANKNIG ||
      process.env.NEXT_PUBLIC_TIME_IST_SOP_RANKING ||
      "11,59",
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
