import type { NextConfig } from "next";

console.log('NEXT_CONFIG: NEXT_DIST_DIR =', process.env.NEXT_DIST_DIR);

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.220.36", "192.168.1.129", "127.0.0.1"],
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
      { source: '/vendor/requisitions', destination: '/vendor/tenders', permanent: true },
      { source: '/vendor/requisitions/:id', destination: '/vendor/tenders/:id', permanent: true },
      { source: '/vendor/submissions', destination: '/vendor/tenders/cvs', permanent: true },
      { source: '/vendor/submissions/history', destination: '/vendor/tenders/cvs', permanent: true },
      { source: '/vendor/history', destination: '/vendor/tenders/cvs', permanent: true },
      { source: '/vendor/profile', destination: '/vendor/account/company', permanent: true },
      { source: '/vendor/documents', destination: '/vendor/account/documents', permanent: true },
      { source: '/vendor/support', destination: '/vendor/help', permanent: true },
      { source: '/vendor/contracts', destination: '/vendor', permanent: true },
      { source: '/vendor/onboarding', destination: '/vendor', permanent: true },
      { source: '/vendor/rates', destination: '/vendor', permanent: true },
      { source: '/vendor/submissions/:id/interview', destination: '/vendor', permanent: true },
    ];
  },
};

export default nextConfig;
