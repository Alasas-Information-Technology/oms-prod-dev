import Image from "next/image";
import { cn } from "../utils";

export function AppLogo({ className }: { className?: string }) {
  return (
    <div className="flex items-center shrink-0">
      <Image
        src="/logos/Logo_DIEZ_xl.svg"
        alt="DIEZ"
        height={28}
        width={140}
        priority
        style={{ width: "auto" }}
        className={cn("h-7 w-auto object-contain cursor-pointer", className)}
      />
    </div>
  );
}
