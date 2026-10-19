
import { EmployeeForm } from "@/components/oms/employees/EmployeeForm";

type PageProps = {
  params: Promise<{
    employeeId: string;
  }>;
};

export default async function EditEmployeePage({
  params,
}: PageProps) {
  const { employeeId } = await params;

  return <EmployeeForm employeeId={employeeId} />;
}
