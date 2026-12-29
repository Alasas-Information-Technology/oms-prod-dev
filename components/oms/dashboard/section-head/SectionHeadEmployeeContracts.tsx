"use client";

import { useState } from "react";

import Link from "next/link";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Users,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import styles from "./SectionHeadDashboard.module.css";

interface EmployeeContract {
  id: string;
  employeeName: string;
  initials: string;
  position: string;
  expiryDate: string;
}

interface SectionHeadEmployeeContractsProps {
  workforceHref: string;
}

type ContractStatus =
  | "Expired"
  | "Expiring soon"
  | "Valid";

const PAGE_SIZE = 5;

/* DEMO EMPLOYEE CONTRACTS */

const EMPLOYEE_CONTRACTS: EmployeeContract[] = [
  {
    id: "contract-1",
    employeeName: "Ahmad Ramzi",
    initials: "AR",
    position: "Senior Civil Engineer",
    expiryDate: "2026-12-28",
  },
  {
    id: "contract-2",
    employeeName: "Yaser Esmaeili",
    initials: "YE",
    position: "FM Helpdesk Operator",
    expiryDate: "2027-01-10",
  },
  {
    id: "contract-3",
    employeeName: "Jerraine Cadiente",
    initials: "JC",
    position: "FM Administrator",
    expiryDate: "2027-06-30",
  },
  {
    id: "contract-4",
    employeeName: "Mohammad Esmaeili",
    initials: "ME",
    position: "Electrical Engineer",
    expiryDate: "2027-06-15",
  },
  {
    id: "contract-5",
    employeeName: "Sivakumar",
    initials: "SK",
    position: "Maintenance Technician",
    expiryDate: "2026-12-18",
  },
  {
    id: "contract-6",
    employeeName: "Sachin",
    initials: "SA",
    position: "Facilities Coordinator",
    expiryDate: "2027-05-31",
  },
  {
    id: "contract-7",
    employeeName: "Michael",
    initials: "MI",
    position: "HVAC Technician",
    expiryDate: "2027-01-15",
  },
  {
    id: "contract-8",
    employeeName: "Bilal",
    initials: "BI",
    position: "Mechanical Technician",
    expiryDate: "2027-08-31",
  },
];

/* CONTRACT STATUS STYLES */

const STATUS_STYLES: Record<ContractStatus, string> = {
  Expired:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400",

  "Expiring soon":
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-400",

  Valid:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-400",
};

/* DATE HELPERS */

function getRemainingDays(expiryDate: string) {
  const today = new Date();

  const currentDay = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const expiryDay = Date.parse(
    `${expiryDate}T00:00:00Z`,
  );

  return Math.round(
    (expiryDay - currentDay) /
      (1000 * 60 * 60 * 24),
  );
}

/* CONTRACT STATUS AND REMAINING DURATION */

function getContractStatus(expiryDate: string): {
  status: ContractStatus;
  label: string;
} {
  const remainingDays =
    getRemainingDays(expiryDate);

  /* EXPIRED CONTRACT */

  if (remainingDays < 0) {
    return {
      status: "Expired",
      label: "Expired",
    };
  }

  /* EXPIRES TODAY */

  if (remainingDays === 0) {
    return {
      status: "Expiring soon",
      label: "Expires today",
    };
  }

  /* LAST 30 DAYS */

  if (remainingDays <= 30) {
    return {
      status: "Expiring soon",
      label:
        remainingDays === 1
          ? "1 day left"
          : `${remainingDays} days left`,
    };
  }

  /* MORE THAN 30 DAYS REMAINING */

  const remainingMonths = Math.floor(
    remainingDays / 30,
  );

  return {
    status: "Valid",
    label:
      remainingMonths === 1
        ? "1 month left"
        : `${remainingMonths} months left`,
  };
}

function formatExpiryDate(expiryDate: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(
    new Date(`${expiryDate}T00:00:00Z`),
  );
}

/* INDIVIDUAL EMPLOYEE CONTRACT CARD */

function EmployeeContractCard({
  employee,
}: {
  employee: EmployeeContract;
}) {
  const contractStatus = getContractStatus(
    employee.expiryDate,
  );

  return (
    <article className="flex min-w-0 flex-col justify-center gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 transition-colors duration-200 hover:border-primary/30 hover:bg-muted/10">

      {/* EMPLOYEE NAME AND POSITION */}

      <div className="flex min-w-0 items-center gap-2.5">

        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-[11px] font-semibold text-secondary dark:bg-secondary-light/10 dark:text-secondary-light">

          {employee.initials}

        </div>

        <div className="min-w-0 flex-1">

          <p
            title={employee.employeeName}
            className="truncate text-xs font-semibold leading-snug text-foreground sm:text-sm"
          >
            {employee.employeeName}
          </p>

          <p
            title={employee.position}
            className="mt-0.5 truncate text-[11px] leading-snug text-muted-foreground"
          >
            {employee.position}
          </p>

        </div>

      </div>

      {/* CONTRACT EXPIRY AND STATUS */}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-1.5">

        <div className="flex min-w-0 items-center gap-1.5">

          <CalendarDays
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />

          <span className="text-[10px] text-muted-foreground">
            Expires:
          </span>

          <span className="text-[11px] font-medium text-foreground tabular-nums">
            {formatExpiryDate(employee.expiryDate)}
          </span>

        </div>

        {/* CONTRACT REMAINING DURATION BADGE */}

        <span
          className={`shrink-0 rounded-md border px-1.5 py-1 text-[10px] font-medium leading-none ${STATUS_STYLES[contractStatus.status]}`}
        >
          {contractStatus.label}
        </span>

      </div>

    </article>
  );
}

/* MAIN EMPLOYEE CONTRACTS COMPONENT */

export function SectionHeadEmployeeContracts({
  workforceHref,
}: SectionHeadEmployeeContractsProps) {
  const [page, setPage] = useState(0);

  const employees = [
    ...EMPLOYEE_CONTRACTS,
  ].sort((first, second) =>
    first.expiryDate.localeCompare(
      second.expiryDate,
    ),
  );

  const totalEmployees = employees.length;

  const totalPages = Math.max(
    1,
    Math.ceil(totalEmployees / PAGE_SIZE),
  );

  const startIndex = page * PAGE_SIZE;

  const endIndex = Math.min(
    startIndex + PAGE_SIZE,
    totalEmployees,
  );

  const visibleEmployees = employees.slice(
    startIndex,
    endIndex,
  );

  const canGoPrevious = page > 0;

  const canGoNext = page < totalPages - 1;

  function handlePrevious() {
    setPage((currentPage) =>
      Math.max(0, currentPage - 1),
    );
  }

  function handleNext() {
    setPage((currentPage) =>
      Math.min(
        totalPages - 1,
        currentPage + 1,
      ),
    );
  }

  return (
    <Card
      surface="default"
      padding="sm"
      className="flex h-full w-full min-w-0 flex-col gap-2.5 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
    >

      {/* HEADER */}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">

        <div className="min-w-0">

          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Employee Contracts
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Outsourced workforce
          </p>

        </div>

        <Button
          asChild
          size="sm"
          className="h-8 gap-1.5 rounded-md bg-secondary px-3 text-xs text-white hover:bg-secondary/90"
        >

          <Link href={workforceHref}>

            View All

            <ArrowUpRight
              className="size-3.5"
              aria-hidden="true"
            />

          </Link>

        </Button>

      </div>

      {/* PAGINATION CONTROLS */}

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border/60 pt-2">

        <p
          aria-live="polite"
          className="text-[11px] text-muted-foreground tabular-nums"
        >

          {totalEmployees > 0
            ? `Showing ${startIndex + 1}–${endIndex} of ${totalEmployees} employees`
            : "No employees"}

        </p>

        <div className="flex shrink-0 items-center gap-1.5">

          <button
            type="button"
            onClick={handlePrevious}
            disabled={!canGoPrevious}
            aria-label="Previous employees"
            className="inline-flex size-7 items-center justify-center rounded-md border border-border text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35"
          >

            <ChevronLeft className="size-4" />

          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNext}
            aria-label="Next employees"
            className="inline-flex size-7 items-center justify-center rounded-md border border-border text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35"
          >

            <ChevronRight className="size-4" />

          </button>

        </div>

      </div>

      {/* EMPLOYEE CONTRACT CARDS */}

      {visibleEmployees.length > 0 ? (

        <div
          key={page}
          className={`${styles.enter} grid min-w-0 flex-1 grid-cols-1 grid-rows-5 gap-2`}
        >

          {visibleEmployees.map((employee) => (
            <EmployeeContractCard
              key={employee.id}
              employee={employee}
            />
          ))}

        </div>

      ) : (

        <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-6 text-center">

          <Users className="size-5 text-muted-foreground" />

          <p className="text-xs font-medium text-foreground">
            No employee contracts
          </p>

          <p className="text-[11px] text-muted-foreground">
            Employee contracts will appear here.
          </p>

        </div>

      )}

    </Card>
  );
}