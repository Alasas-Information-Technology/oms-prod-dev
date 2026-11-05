
import {
  AppShellSwitcher,
} from "@/components/oms/self-service/AppShellSwitcher";

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShellSwitcher>
      {children}
    </AppShellSwitcher>
  );
}
