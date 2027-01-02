import { notFound } from "next/navigation";

export default async function KitPage() {
  if (process.env.NEXT_PUBLIC_DEV_KIT !== "true") notFound();
  const { default: Kit } = await import("./Kit");
  return <Kit />;
}
