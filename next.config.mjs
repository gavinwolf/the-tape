/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["@react-email/render", "@react-email/components"],
};

export default nextConfig;
