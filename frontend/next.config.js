/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ignore ESLint errors during production builds
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Keep TypeScript configuration
  typescript: {
    tsconfigPath: "./tsconfig.json",
    ignoreBuildErrors: true,
  },

  // Image domains
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
      },
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "*.cloudinary.com",
      },
    ],
  },

  async rewrites() {
    return [
      { source: '/api/avatar/:path*', destination: 'https://ik.imagekit.io/ae0eobb57/avatars/:path*' },
      {
        source: "/api/v1/users/wallet/:path*",
        destination: "/api/v1/wallet/:path*",
      },
      {
        source: "/api/v1/users/wallet",
        destination: "/api/v1/wallet",
      },
    ];
  },
};

module.exports = nextConfig;
