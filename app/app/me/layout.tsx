import {
  EssLayout,
} from "@/components/oms/self-service/EssLayout";

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <EssLayout>
      {children}
    </EssLayout>
  );
}