import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],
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
