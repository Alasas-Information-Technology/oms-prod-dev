import { Metadata } from 'next';
import { RouteExplorer } from '@/components/request-flow/RouteExplorer';

export const metadata: Metadata = {
  title: 'Contract Routes | The Allocation Model',
  description: 'Explore the seven workforce contracting routes supported by DIEZ governance.',
};

export default function RequisitionRoutesPage() {
  return <RouteExplorer />;
}

