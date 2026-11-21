"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

import { HangingIdCard } from "@/components/lightswind/hanging-id-card";

type EmployeeHangingIdCardProps = {
  name?: string;
  nameArabic?: string;
  role?: string;
  roleArabic?: string;
  badgeId?: string;
  photoSrc?: string;
};

export function EmployeeHangingIdCard({
  name = "Peer Kani",
  nameArabic = "بير كاني",
  role = "Executive",
  roleArabic = "تنفيذي",
  badgeId = "1056",
  photoSrc = "/images/DIEZ_Logo_white.png",
}: EmployeeHangingIdCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-label="Employee identification card"
      className="relative flex h-[280px] w-full items-start justify-center overflow-hidden"
    >
      <motion.div
        className="absolute inset-x-0 top-0 flex justify-center"
        initial={
          reduceMotion
            ? false
            : {
                y: -340,
                opacity: 0,
              }
        }
        animate={{
          y: 0,
          opacity: 1,
        }}
        transition={{
          duration: 2.2,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <div className="origin-top scale-[0.9]">
          <HangingIdCard
            name={name}
            role={role}
            badgeId={badgeId}
            accentColor="#1756e9"
            ropeColor="#1154d7"
            ropeLength={12}
            className="[&_.w-52]:!w-[340px] [&>p]:!hidden"
          >
            <div className="w-full bg-white text-[#132348]">
              <div className="relative h-[112px] bg-gradient-to-br from-[#1689ff] via-[#1559d2] to-[#15205c] px-4 pt-4 text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-11 shrink-0 items-center justify-center rounded-md border border-[#dfb13a] bg-[#f4c542] shadow-sm">
                    <div className="relative h-5 w-7 overflow-hidden rounded-[3px] border border-[#c79320]">
                      <div className="absolute left-1/2 top-0 h-full w-px bg-[#c79320]" />
                      <div className="absolute left-0 top-1/2 h-px w-full bg-[#c79320]" />
                      <div className="absolute left-1/4 top-0 h-1/2 w-px bg-[#c79320]" />
                      <div className="absolute left-3/4 top-1/2 h-1/2 w-px bg-[#c79320]" />
                    </div>
                  </div>

                  <Image
                    src="/logos/DIEZ_Logo_white.png"
                    alt="DIEZ logo"
                    width={85}
                    height={42}
                    className="h-10 w-[85px] shrink-0 object-contain"
                  />

                  <div className="min-w-0 border-l border-white/60 pl-2">
                    <p className="text-[10px] font-semibold leading-tight">
                      Dubai Integrated
                    </p>
                    <p className="text-[10px] font-semibold leading-tight">
                      Economic Zones
                    </p>
                    <p
                      lang="ar"
                      dir="rtl"
                      className="mt-1 text-[8px] leading-tight"
                    >
                      دبي للمناطق الاقتصادية المتكاملة
                    </p>
                  </div>
                </div>

                <div className="absolute -bottom-[36px] left-1/2 z-10 size-[76px] -translate-x-1/2 overflow-hidden rounded-full border-[4px] border-white bg-slate-100 shadow-md">
                  <Image
                    src={photoSrc}
                    alt={`${name} employee portrait`}
                    fill
                    sizes="76px"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="px-4 pb-4 pt-11">
                <div className="grid grid-cols-[1fr_1px_1fr] items-center gap-3">
                  <div className="min-w-0 text-center">
                    <p className="truncate text-[16px] font-bold leading-tight">
                      {name}
                    </p>

                    <p className="mt-1 text-[11px] text-slate-500">
                      {role}
                    </p>
                  </div>

                  <div className="h-11 bg-slate-200" />

                  <div className="min-w-0 text-center">
                    <p
                      lang="ar"
                      dir="rtl"
                      className="truncate text-[17px] font-bold leading-tight"
                    >
                      {nameArabic}
                    </p>

                    <p
                      lang="ar"
                      dir="rtl"
                      className="mt-1 text-[12px] text-slate-500"
                    >
                      {roleArabic}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 items-center gap-3 border-t border-slate-100 pt-3">
                  <div className="text-center">
                    <span className="text-[13px] font-semibold text-[#15254b]">
                      ID:
                    </span>{" "}
                    <span className="text-[16px] font-bold text-[#1756e9]">
                      {badgeId}
                    </span>
                  </div>

                  <div className="flex justify-center">
                    <span className="rounded-full bg-[#1756e9] px-6 py-1 text-[11px] font-bold tracking-wide text-white">
                      ACTIVE
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </HangingIdCard>
        </div>
      </motion.div>
    </section>
  );
}