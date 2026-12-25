"use client"

import { LoginForm } from "@/components/auth/login-form";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { FestivalSlot } from "@/components/festival/FestivalProvider";
import Image from "next/image";
import { shellIcons } from "@/components/ui/layouts/internal-shell-icons";

const themeIcons = { light: shellIcons.sun, dark: shellIcons.moon };

export default function LoginPage() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-card dark:bg-background lg:grid lg:grid-cols-2 lg:items-center lg:gap-6 lg:overflow-hidden lg:p-8">
      {/* DIEZ Logo on top-left */}
      {/* <a href="#" className="flex items-center gap-2 self-center font-medium absolute top-5 left-6 sm:left-10 z-20">
        <Image src={"/logos/DIEZ_Logo_white.svg"} alt="DIEZ_logo" width={130} height={130} style={{ height: "auto" }} priority />
      </a> */}

      {/* Theme Toggler on top-right */}
      <div className="absolute top-5 right-6 sm:right-10 z-20">
        <AnimatedThemeToggler
          variant="circle"
          icons={themeIcons}
          duration={500}
          className="border border-white/20 bg-white/10 text-white hover:bg-white/20 shadow-xs"
        />
      </div>

      {/* Top 50vh Brand Banner */}
      <div className="relative w-full bg-secondary dark:bg-surface px-6 pb-6 pt-5 text-internal-nav-foreground sm:px-10 lg:absolute lg:inset-x-0 lg:top-0 lg:h-[50vh] lg:pb-8 lg:pt-28">
        <div className="max-w-xl">

          <div className="max-w-lg">
            <Image
              src={"/logos/logo.png"}
              alt="login-illustration"
              width={120} height={130}
              className="h-auto w-16 lg:w-[120px]"
              priority
            // className="absolute right-[43%] bottom-[-4px] hidden lg:block"
            />
            <h1 className="mb-2 text-2xl font-bold leading-tight text-internal-nav-foreground dark:text-foreground sm:text-4xl">
              RASIKH
            </h1>
            {/* <h4 className="text-2xl sm:text-3xl mb-2 text-primary-foreground font-medium">
            Engineered for DIEZ.
          </h4> */}
            <p className="max-w-lg pe-5 text-sm leading-relaxed text-internal-nav-foreground/85 dark:text-text-secondary lg:pe-0 lg:text-base">
              A single, highly secure system that makes it easy to manage your workers, approve contractors, and handle all your business purchasing from start to finish.
            </p>
            <FestivalSlot name="login-scene" />
          </div>

          <Image
            src={"/images/illustrations/mobile-office.svg"}
            alt="login-illustration"
            width={300} height={130}
            style={{ height: "auto" }}
            priority
            className="absolute right-[43%] bottom-[-4px] hidden lg:block"
          />

        </div>
      </div>

      {/* Left Column (additions within user's designated left space) */}
      <div className="w-full h-full gap-6 hidden lg:flex flex-col justify-end pb-8 z-10">

        <p className="text-xs text-muted-foreground">
          Dubai Integrated Economic Zones Authority © {new Date().getFullYear()}. All rights reserved.
        </p>
      </div>

      {/* Right Column: User's form container */}
      <div className="relative z-10 flex w-full flex-col items-center px-4 py-5 sm:px-6 lg:p-0">
        <div className="w-full lg:min-w-md! max-w-lg!">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
