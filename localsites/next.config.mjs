/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // This folder sits inside another Next.js project, so say where our root is.
  turbopack: { root: import.meta.dirname },
};
export default nextConfig;
