import { notFound } from "next/navigation";

export default async function KitPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { default: Kit } = await import("./Kit");
  return <Kit />;
}
