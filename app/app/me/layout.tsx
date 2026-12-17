import { employeeAudience } from "@/lib/navigation/employee-access.server";
import MySpace from "./MySpace";

export default async function MySpaceLayout({ children }: { children: React.ReactNode }) {
  const audience = await employeeAudience();
  return <MySpace audience={audience}>{children}</MySpace>;
}
