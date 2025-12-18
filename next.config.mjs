/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // ✅ Static export for Tauri
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true, // ✅ Required for static export
  },
};

export default nextConfig
