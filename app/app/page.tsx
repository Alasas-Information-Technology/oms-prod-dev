import UserDashboardPage from "@/components/oms/dashboard/UserDashboardPage";
import { employeeAudience } from "@/lib/navigation/employee-access.server";

export default async function Home() {
  return <UserDashboardPage outsourced={await employeeAudience() === "OUTSOURCED"} />;
}
