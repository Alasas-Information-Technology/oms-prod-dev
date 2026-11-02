
import { EmployeeProfile } from "@/components/oms/employees/EmployeeProfile";

type Props = {
  params: Promise<{
    employeeId: string;
  }>;
};

export default async function EmployeePage({
  params,
}: Props) {
  const { employeeId } = await params;

  return <EmployeeProfile id={employeeId} />;
}
