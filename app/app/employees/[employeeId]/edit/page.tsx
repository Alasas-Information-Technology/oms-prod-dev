
import { EmployeeForm } from "@/components/oms/employees/EmployeeForm";

type Props = {
  params: Promise<{
    employeeId: string;
  }>;
};

export default async function EditEmployeePage({
  params,
}: Props) {
  const { employeeId } = await params;

  return (
    <EmployeeForm
      employeeId={employeeId}
      mode="edit"
    />
  );
}
