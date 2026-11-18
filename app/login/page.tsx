"use client"

import { LoginForm } from "@/components/auth/login-form";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import Image from "next/image";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2 items-center justify-center gap-6 bg-card dark:bg-background p-4 md:p-6 lg:p-8 relative overflow-hidden">
      {/* DIEZ Logo on top-left */}
      {/* <a href="#" className="flex items-center gap-2 self-center font-medium absolute top-5 left-6 sm:left-10 z-20">
        <Image src={"/logos/DIEZ_Logo_white.svg"} alt="DIEZ_logo" width={130} height={130} style={{ height: "auto" }} priority />
      </a> */}

      {/* Theme Toggler on top-right */}
      <div className="absolute top-5 right-6 sm:right-10 z-20">
        <AnimatedThemeToggler
          variant="circle"
          duration={500}
          className="border border-white/20 bg-white/10 text-white hover:bg-white/20 shadow-xs"
        />
      </div>

      {/* Top 50vh Brand Banner */}
      <div className="absolute left-0 top-0 w-full h-[50vh] bg-secondary dark:bg-secondary px-6 sm:px-10 pt-24 sm:pt-28 pb-8 text-primary-foreground! z-0">
        <div className="max-w-xl">

          <div className="max-w-lg">
            <Image
              src={"/logos/logo.png"}
              alt="login-illustration"
              width={120} height={130}
              style={{ height: "auto" }}
              priority
            // className="absolute right-[43%] bottom-[-4px] "
            />
            <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-primary-foreground leading-tight">
              RASIKH
            </h1>
            {/* <h4 className="text-2xl sm:text-3xl mb-2 text-primary-foreground font-medium">
            Engineered for DIEZ.
          </h4> */}
            <p className="text-md text-primary-foreground/80 leading-relaxed max-w-lg">
              A single, highly secure system that makes it easy to manage your workers, approve contractors, and handle all your business purchasing from start to finish.
            </p>
          </div>

          <Image
            src={"/images/illustrations/mobile-office.svg"}
            alt="login-illustration"
            width={300} height={130}
            style={{ height: "auto" }}
            priority
            className="absolute right-[43%] bottom-[-4px] "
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
      <div className="flex flex-col w-full justify-end items-center gap-6 z-10 pt-[42vh] lg:pt-0">
        <div className="w-full lg:min-w-md! max-w-lg!">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
