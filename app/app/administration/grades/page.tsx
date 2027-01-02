import { getAuthSession } from "@/app/actions/auth";
import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { SalaryGradeWorkspace } from "@/components/oms/salary-grade/SalaryGradeWorkspace";
import { SGMastersWorkspace } from "@/components/oms/salary-grade/sg-masters/SGMastersWorkspace";
import { userHasRole, userHasPermission } from "@/lib/navigation/internal-nav";

export default async function GradesPage() {
  const user = await getAuthSession();
  if (!user || user === "REFRESH_REQUIRED" || !(user.isSuperAdmin || userHasRole(user.roles, ["SYSTEM_ADMIN", "ADMIN"]) || userHasPermission(user.permissions, "ORG.VIEW"))) {
    return <p role="alert">You don’t have access to grades.</p>;
  }
  return <ModuleTabs label="Grades" tabs={[
    { id: "grades", label: "Grades", content: <SalaryGradeWorkspace /> },
    { id: "reference", label: "Reference data", content: <SGMastersWorkspace /> },
  ]} />;
}
