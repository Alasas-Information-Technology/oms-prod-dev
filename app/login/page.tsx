"use client";

import Image from "next/image";
import { LoginForm } from "@/components/auth/login-form";
import { FestivalSlot } from "@/components/festival/FestivalProvider";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { shellIcons } from "@/components/ui/layouts/internal-shell-icons";

const themeIcons = { light: shellIcons.sun, dark: shellIcons.moon };

export default function LoginPage() {
  return (
    <div className="w-screen relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[linear-gradient(145deg,#1d2240_0%,#252c52_50%,#191f3a_100%)] px-4 py-8 text-foreground dark:bg-[linear-gradient(180deg,#050811_0%,#0b1020_65%,#111933_100%)] sm:px-6">
      {/* Subtle Ambient Dots */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute left-[14%] top-[18%] size-1.5 rounded-full bg-teal-300/35" />
        <span className="absolute left-[52%] top-[8%] size-1.5 rounded-full bg-white/25" />
        <span className="absolute right-[12%] top-[24%] size-1 rounded-full bg-indigo-300/40" />
        <span className="absolute left-[10%] bottom-[26%] size-1 rounded-full bg-white/20" />
        <span className="absolute right-[18%] bottom-[22%] size-1.5 rounded-full bg-teal-300/25" />
      </div>

      <img src="/images/illustrations/christmas/background-bottom.svg" 
      alt="decorative background image"
      className="w-screen pointer-events-none absolute inset-x-0 bottom-0 object-fit"
      />

      {/* Main Centered Auth Card */}
      <main className="relative z-10 w-full max-w-[1024px]! overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0d121a]">
        {/* Card Header Bar */}
        <header className="flex items-center justify-between px-6 pt-5 pb-2 sm:px-8 sm:pt-6 border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#23294d] p-1.5 shadow-2xs dark:border dark:border-[#6fc9c8]/30 dark:bg-[#0f262a]">
              <Image
                src="/c-white-logo.png"
                alt="RASIKH"
                width={20}
                height={20}
                className="size-5 object-contain"
                priority
              />
            </span>
            <span className="text-base font-bold tracking-tight text-foreground">
              RASIKH
            </span>
            <span className="rounded-full bg-[#e4f5f5] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#1d7a79] dark:bg-[#102a2e] dark:text-[#6fc9c8]">
              DIEZ OMS
            </span>
          </div>

          <AnimatedThemeToggler
            variant="circle"
            icons={themeIcons}
            duration={500}
            className="size-9 rounded-lg border border-border bg-card text-foreground shadow-2xs hover:bg-muted dark:border-white/10 dark:bg-[#151c27] dark:text-slate-200 dark:hover:bg-[#1c2533]"
          />
        </header>

        {/* Two-Column Content */}
        <div className="grid grid-cols-1 md:grid-cols-5 md:divide-x md:divide-border/70 dark:md:divide-white/10">
          {/* Left Column: Illustration & Description */}
          <div className="hidden md:flex flex-col col-span-3 items-center justify-center px-6 py-8 sm:px-10 sm:py-10">
            <Image
              src="/images/illustrations/login-portal-scene.svg"
              alt="Layered organic architectural portal depicting DIEZ workforce and governance"
              width={448}
              height={300}
              priority
              className="h-auto w-full max-w-[448px]"
            />
            <p className="mt-4 max-w-[290px] text-center text-xs leading-relaxed text-muted-foreground dark:text-slate-400">
              Unified outsourced workforce, vendor accreditation, and FLEXIS
              procurement governance.
            </p>
            <FestivalSlot name="login-scene" />
          </div>

          {/* Right Column: Login Form */}
          <div className="flex flex-col col-span-2 justify-center px-6 py-8 sm:px-10 sm:py-10 bg-background/60">
            <LoginForm />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-5 text-center">
        <p className="text-xs text-white/70 dark:text-slate-400">
          Dubai Integrated Economic Zones Authority © {new Date().getFullYear()}.
          All rights reserved.
        </p>
      </footer>
    </div>
  );
}
