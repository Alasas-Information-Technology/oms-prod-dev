
import { VendorDetails } from '@/components/oms/vendors/VendorDetails';

export default async function VendorDetailsPage({
  params,
}: {
  params: Promise<{ vendorId: string }>;
}) {
  const { vendorId } = await params;

  return <VendorDetails id={vendorId} />;
}
