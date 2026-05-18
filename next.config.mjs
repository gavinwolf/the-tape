/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ["@react-email/render", "@react-email/components"],
  },
};

export default nextConfig;
