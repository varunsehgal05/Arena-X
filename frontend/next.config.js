/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'ui-avatars.com' },
    ],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/users/wallet/:path*',
        destination: '/api/v1/wallet/:path*',
      },
      {
        source: '/api/v1/users/wallet',
        destination: '/api/v1/wallet',
      },
    ];
  },
}

module.exports = nextConfig
