/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'ui-avatars.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: '*.cloudinary.com' },
    ],
  },
  // TypeScript: enforce strict checking during builds
  typescript: {
    tsconfigPath: './tsconfig.json',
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
