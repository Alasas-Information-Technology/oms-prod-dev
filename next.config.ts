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
      { source: '/app/dashboard', destination: '/app', permanent: false },
      { source: '/app/user-dashboard', destination: '/app', permanent: true },
      { source: '/app/my-profile', destination: '/app/me', permanent: true },
      { source: '/app/my-docs', destination: '/app/me', permanent: false },
      { source: '/app/attendance', destination: '/app/me/attendance', permanent: true },
      { source: '/app/leave', destination: '/app/me/leave', permanent: true },
      { source: '/app/work-management', destination: '/app/me/work-reports', permanent: true },
      { source: '/app/work-management/add', destination: '/app/me/work-reports', permanent: true },
      { source: '/app/profile', destination: '/app/me/security', permanent: true },
      { source: '/users', destination: '/app/administration/users', permanent: true },
      { source: '/users/new', destination: '/app/employees/new', permanent: true },
      { source: '/users/vendors', destination: '/app/administration/users?type=vendor', permanent: true },
      { source: '/app/hr-review', destination: '/app/approvals?tab=mine', permanent: true },
      { source: '/app/procurement', destination: '/app/sourcing', permanent: true },
      { source: '/app/settings/functional-areas', destination: '/app/settings/job-families', permanent: true },
      { source: '/app/settings/job-descriptions', destination: '/app/settings/job-families', permanent: true },
      { source: '/app/administration/master-data/business-units', destination: '/app/administration/organization?view=grouped&type=BU_SECTOR', permanent: true },
      { source: '/app/administration/master-data/departments', destination: '/app/administration/organization?view=grouped&type=DEPARTMENT', permanent: true },
      { source: '/app/administration/master-data/sections', destination: '/app/administration/organization?view=grouped&type=SECTION', permanent: true },
      { source: '/app/administration/users/new', destination: '/app/employees/new', permanent: true },
      { source: '/users/:id', destination: '/app/administration/users/:id', permanent: true },
      { source: '/app/approvals/:id', destination: '/app/approvals?task=:id', permanent: true },
      { source: '/app/hr-review/:requestId/send-back', destination: '/app/requests/:requestId', permanent: true },
      { source: '/app/requests/:id/advice', destination: '/app/requests/:id/edit', permanent: true },
      { source: '/app/sourcing/:caseId((?!overview(?:/|$))[^/]+)', destination: '/app/go/case/:caseId', permanent: true },
      { source: '/app/sourcing/:caseId/candidates/:candidateId/evidence', destination: '/app/go/candidate/:candidateId', permanent: true },
      { source: '/app/sourcing/:caseId/candidates/:candidateId', destination: '/app/go/candidate/:candidateId', permanent: true },
      { source: '/app/selection/candidates/:candidateId/evidence', destination: '/app/go/candidate/:candidateId', permanent: true },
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
