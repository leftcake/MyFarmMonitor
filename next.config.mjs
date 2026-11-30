/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config, { dev }) => {
    // Windows file watchers/antivirus can race while Webpack renames its cache packs.
    // Production builds remain cached/optimized; development avoids the flaky disk cache.
    if (dev) config.cache = false;
    return config;
  },
};
export default nextConfig;
