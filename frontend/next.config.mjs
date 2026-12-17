/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root: import.meta.dirname },
  reactCompiler: true,
  reactStrictMode: true,
};

export default nextConfig;
