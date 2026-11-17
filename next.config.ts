import type { NextConfig } from "next";

console.log('NEXT_CONFIG: NEXT_DIST_DIR =', process.env.NEXT_DIST_DIR);

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],
  experimental: {
    agentUpgrade: false,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      {
        source: '/users/new',
        destination: '/app/employees/new',
        permanent: false,
      },
      {
        source: '/app/administration/users/new',
        destination: '/app/employees/new',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
