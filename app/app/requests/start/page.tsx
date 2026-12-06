import { Metadata } from 'next';
import { StartPage } from '@/components/request-flow/StartPage';

export const metadata: Metadata = {
  title: 'Expertise on Demand | Workforce Requests',
  description: 'Tell us your team need and get instant routing advice across all contract models.',
};

export default function RequisitionStartPage() {
  return <StartPage />;
}

