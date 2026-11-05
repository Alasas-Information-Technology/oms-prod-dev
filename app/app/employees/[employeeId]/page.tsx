
import { EmployeeDetailShell } from "@/components/oms/employees/detail/EmployeeDetailShell";

type Props = {
  params: Promise<{
    employeeId: string;
  }>;
};

export default async function EmployeePage({
  params,
}: Props) {
  const { employeeId } = await params;

  return <EmployeeDetailShell id={employeeId} />;
}
