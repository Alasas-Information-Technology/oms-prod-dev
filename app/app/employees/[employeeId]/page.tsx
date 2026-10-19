
import { EmployeeProfile } from "@/components/oms/employees/EmployeeProfile";

type PageProps = {
  params: Promise<{
    employeeId: string;
  }>;
};

export default async function EmployeePage({
  params,
}: PageProps) {
  const { employeeId } = await params;

  return <EmployeeProfile id={employeeId} />;
}
