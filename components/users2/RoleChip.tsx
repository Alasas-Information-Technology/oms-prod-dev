"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

export interface RoleChipProps {
  roleCode?: string;
  roleName?: string;
  className?: string;
  size?: "sm" | "md";
}

interface RoleStyle {
  background: string;
  border: string;
  text: string;
  dot: string;
  dotGlow: string;
}

function normalizeText(value?: string) {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function formatRoleName(value?: string) {
  if (!value) {
    return "Unassigned";
  }

  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

/*
  Every role uses a distinct combination derived only from the
  Rafid / DIEZ palette:

  Navy       #18366F
  Blue       #6685D5
  Turquoise  #34C3AE
  Purple     #7474C1
*/

const ROLE_STYLES: Record<
  string,
  RoleStyle
> = {
  DEPARTMENT_REQUESTOR: {
    background: "#EEF4FF",
    border: "#9FB9F3",
    text: "#18366F",
    dot: "#6685D5",
    dotGlow:
      "0 0 7px rgba(102,133,213,0.40)",
  },

  REQUESTER: {
    background: "#F5F8FF",
    border: "#BCCCF1",
    text: "#35558F",
    dot: "#88A1DF",
    dotGlow:
      "0 0 7px rgba(136,161,223,0.40)",
  },

  REQUESTOR: {
    background: "#E9F0FF",
    border: "#89A7EB",
    text: "#18366F",
    dot: "#4F73C5",
    dotGlow:
      "0 0 7px rgba(79,115,197,0.42)",
  },

  LINE_MANAGER: {
    background: "#F0F1FF",
    border: "#A5ACE9",
    text: "#394586",
    dot: "#7474C1",
    dotGlow:
      "0 0 7px rgba(116,116,193,0.42)",
  },

  SECTION_HEAD: {
    background: "#F5F3FF",
    border: "#BBB4ED",
    text: "#4D438E",
    dot: "#8D83D3",
    dotGlow:
      "0 0 7px rgba(141,131,211,0.42)",
  },

  HEAD_OF_DEPARTMENT: {
    background: "#ECEEFF",
    border: "#929CDE",
    text: "#283878",
    dot: "#5E69B8",
    dotGlow:
      "0 0 7px rgba(94,105,184,0.42)",
  },

  HOD: {
    background: "#ECEEFF",
    border: "#929CDE",
    text: "#283878",
    dot: "#5E69B8",
    dotGlow:
      "0 0 7px rgba(94,105,184,0.42)",
  },

  HR_SPECIALIST: {
    background: "#F2F0FF",
    border: "#AFA7EA",
    text: "#55458E",
    dot: "#7474C1",
    dotGlow:
      "0 0 7px rgba(116,116,193,0.45)",
  },

  GLOBAL_HR_MANAGER: {
    background: "#EDEAFF",
    border: "#958AD9",
    text: "#443576",
    dot: "#6255AD",
    dotGlow:
      "0 0 7px rgba(98,85,173,0.45)",
  },

  HR_MANAGER: {
    background: "#F4F1FF",
    border: "#B0A7EA",
    text: "#4F4388",
    dot: "#8176C9",
    dotGlow:
      "0 0 7px rgba(129,118,201,0.42)",
  },

  HR: {
    background: "#F7F5FF",
    border: "#C4BEEF",
    text: "#5C528F",
    dot: "#958BD3",
    dotGlow:
      "0 0 7px rgba(149,139,211,0.40)",
  },

  FINANCE_MANAGER: {
    background: "#E9FBF7",
    border: "#84D7C9",
    text: "#176E62",
    dot: "#34C3AE",
    dotGlow:
      "0 0 7px rgba(52,195,174,0.42)",
  },

  FINANCE: {
    background: "#F1FCFA",
    border: "#AFE5DC",
    text: "#287A70",
    dot: "#59CFBD",
    dotGlow:
      "0 0 7px rgba(89,207,189,0.42)",
  },

  FINANCE_CONTROLLER: {
    background: "#E5FAF5",
    border: "#6DD1C0",
    text: "#12675D",
    dot: "#25AD9A",
    dotGlow:
      "0 0 7px rgba(37,173,154,0.42)",
  },

  FINANCE_APPROVER: {
    background: "#E0F7F2",
    border: "#60C5B4",
    text: "#115D54",
    dot: "#219B8A",
    dotGlow:
      "0 0 7px rgba(33,155,138,0.42)",
  },

  PROCUREMENT_OFFICER: {
    background: "#EDF7FF",
    border: "#9EC4EB",
    text: "#24527F",
    dot: "#568BC2",
    dotGlow:
      "0 0 7px rgba(86,139,194,0.42)",
  },

  PROCUREMENT: {
    background: "#F2F8FF",
    border: "#BAD0EA",
    text: "#365C84",
    dot: "#7398C3",
    dotGlow:
      "0 0 7px rgba(115,152,195,0.42)",
  },

  MAIN_INTERVIEWER: {
    background: "#EEF2FF",
    border: "#A3B4E8",
    text: "#334B8A",
    dot: "#637FCB",
    dotGlow:
      "0 0 7px rgba(99,127,203,0.42)",
  },

  PANEL_INTERVIEWER: {
    background: "#F4F3FF",
    border: "#BBB6E9",
    text: "#504984",
    dot: "#8E86CB",
    dotGlow:
      "0 0 7px rgba(142,134,203,0.42)",
  },

  INTERVIEWER: {
    background: "#F6F5FF",
    border: "#C7C2EC",
    text: "#5B558A",
    dot: "#9A94CF",
    dotGlow:
      "0 0 7px rgba(154,148,207,0.42)",
  },

  SYSTEM_ADMINISTRATOR: {
    background: "#E9EEF8",
    border: "#8196C3",
    text: "#18366F",
    dot: "#18366F",
    dotGlow:
      "0 0 8px rgba(24,54,111,0.42)",
  },

  SYSTEM_ADMIN: {
    background: "#E9EEF8",
    border: "#8196C3",
    text: "#18366F",
    dot: "#18366F",
    dotGlow:
      "0 0 8px rgba(24,54,111,0.42)",
  },

  ORG_ADMIN: {
    background: "#EBF1FB",
    border: "#92A8CF",
    text: "#234273",
    dot: "#365A92",
    dotGlow:
      "0 0 7px rgba(54,90,146,0.42)",
  },

  ORGANIZATION_ADMINISTRATOR: {
    background: "#EBF1FB",
    border: "#92A8CF",
    text: "#234273",
    dot: "#365A92",
    dotGlow:
      "0 0 7px rgba(54,90,146,0.42)",
  },

  AUDITOR: {
    background: "#F1F4FA",
    border: "#B3C0D8",
    text: "#405375",
    dot: "#7083A5",
    dotGlow:
      "0 0 7px rgba(112,131,165,0.40)",
  },

  SECURITY_AUDITOR: {
    background: "#EDF1F8",
    border: "#A5B2CA",
    text: "#344A6D",
    dot: "#607596",
    dotGlow:
      "0 0 7px rgba(96,117,150,0.40)",
  },

  WORKFLOW_ADMIN: {
    background: "#ECEBFF",
    border: "#A39BDF",
    text: "#493D85",
    dot: "#7064BA",
    dotGlow:
      "0 0 7px rgba(112,100,186,0.42)",
  },

  WORK_COMPLETION_ASSIGNEE: {
    background: "#E8FAF7",
    border: "#8DD8CB",
    text: "#176C62",
    dot: "#3AB8A6",
    dotGlow:
      "0 0 7px rgba(58,184,166,0.42)",
  },

  VENDOR_USER: {
    background: "#EDF5FF",
    border: "#A9C6E9",
    text: "#2F5985",
    dot: "#5C88B7",
    dotGlow:
      "0 0 7px rgba(92,136,183,0.42)",
  },
};

const DEFAULT_STYLES: RoleStyle[] = [
  {
    background: "#EEF4FF",
    border: "#AFC4F3",
    text: "#18366F",
    dot: "#6685D5",
    dotGlow:
      "0 0 7px rgba(102,133,213,0.42)",
  },
  {
    background: "#EAFBF7",
    border: "#99DDD1",
    text: "#176C62",
    dot: "#34C3AE",
    dotGlow:
      "0 0 7px rgba(52,195,174,0.42)",
  },
  {
    background: "#F2F0FF",
    border: "#B2ACEB",
    text: "#51468C",
    dot: "#7474C1",
    dotGlow:
      "0 0 7px rgba(116,116,193,0.42)",
  },
  {
    background: "#EDF1FA",
    border: "#A2B0CE",
    text: "#284674",
    dot: "#36598C",
    dotGlow:
      "0 0 7px rgba(54,89,140,0.42)",
  },
  {
    background: "#F3F7FF",
    border: "#C1D0EE",
    text: "#405B8E",
    dot: "#849DD6",
    dotGlow:
      "0 0 7px rgba(132,157,214,0.42)",
  },
  {
    background: "#F6F4FF",
    border: "#C9C2EE",
    text: "#625990",
    dot: "#978DD0",
    dotGlow:
      "0 0 7px rgba(151,141,208,0.42)",
  },
];

function getHash(value: string) {
  let hash = 0;

  for (
    let index = 0;
    index < value.length;
    index += 1
  ) {
    hash =
      value.charCodeAt(index) +
      ((hash << 5) - hash);
  }

  return Math.abs(hash);
}

function getRoleKey(
  roleCode?: string,
  roleName?: string,
) {
  const code =
    normalizeText(roleCode);

  const name =
    normalizeText(roleName);

  const combined =
    `${code} ${name}`;

  if (
    combined.includes(
      "department requestor",
    )
  ) {
    return "DEPARTMENT_REQUESTOR";
  }

  if (
    combined.includes(
      "department requester",
    )
  ) {
    return "DEPARTMENT_REQUESTOR";
  }

  if (
    combined.includes(
      "global hr manager",
    )
  ) {
    return "GLOBAL_HR_MANAGER";
  }

  if (
    combined.includes(
      "hr specialist",
    )
  ) {
    return "HR_SPECIALIST";
  }

  if (
    combined.includes(
      "hr manager",
    )
  ) {
    return "HR_MANAGER";
  }

  if (
    combined.includes(
      "finance manager",
    )
  ) {
    return "FINANCE_MANAGER";
  }

  if (
    combined.includes(
      "finance controller",
    )
  ) {
    return "FINANCE_CONTROLLER";
  }

  if (
    combined.includes(
      "finance approver",
    )
  ) {
    return "FINANCE_APPROVER";
  }

  if (
    combined.includes(
      "procurement officer",
    )
  ) {
    return "PROCUREMENT_OFFICER";
  }

  if (
    combined.includes(
      "main interviewer",
    )
  ) {
    return "MAIN_INTERVIEWER";
  }

  if (
    combined.includes(
      "panel interviewer",
    )
  ) {
    return "PANEL_INTERVIEWER";
  }

  if (
    combined.includes(
      "system administrator",
    )
  ) {
    return "SYSTEM_ADMINISTRATOR";
  }

  if (
    combined.includes(
      "organization administrator",
    )
  ) {
    return "ORGANIZATION_ADMINISTRATOR";
  }

  if (
    combined.includes(
      "head of department",
    )
  ) {
    return "HEAD_OF_DEPARTMENT";
  }

  if (
    combined.includes(
      "section head",
    )
  ) {
    return "SECTION_HEAD";
  }

  if (
    combined.includes(
      "line manager",
    )
  ) {
    return "LINE_MANAGER";
  }

  if (
    combined.includes(
      "workflow admin",
    )
  ) {
    return "WORKFLOW_ADMIN";
  }

  if (
    combined.includes(
      "security auditor",
    )
  ) {
    return "SECURITY_AUDITOR";
  }

  if (
    combined.includes(
      "work completion",
    )
  ) {
    return "WORK_COMPLETION_ASSIGNEE";
  }

  if (
    combined.includes(
      "vendor user",
    )
  ) {
    return "VENDOR_USER";
  }

  const normalizedCode =
    (roleCode || "")
      .trim()
      .toUpperCase()
      .replace(
        /[\s-]+/g,
        "_",
      );

  if (
    ROLE_STYLES[
      normalizedCode
    ]
  ) {
    return normalizedCode;
  }

  if (
    combined ===
      "requester" ||
    combined.includes(
      " requester",
    )
  ) {
    return "REQUESTER";
  }

  if (
    combined.includes(
      "requestor",
    )
  ) {
    return "REQUESTOR";
  }

  if (
    combined.includes(
      "finance",
    )
  ) {
    return "FINANCE";
  }

  if (
    combined.includes(
      "procurement",
    )
  ) {
    return "PROCUREMENT";
  }

  if (
    combined.includes(
      "interviewer",
    )
  ) {
    return "INTERVIEWER";
  }

  if (
    combined.includes(
      "auditor",
    )
  ) {
    return "AUDITOR";
  }

  if (
    combined === "hr" ||
    combined
      .split(" ")
      .includes("hr")
  ) {
    return "HR";
  }

  return normalizedCode;
}

function getRoleStyle(
  roleCode?: string,
  roleName?: string,
): RoleStyle {
  const key =
    getRoleKey(
      roleCode,
      roleName,
    );

  if (
    ROLE_STYLES[key]
  ) {
    return ROLE_STYLES[
      key
    ];
  }

  const seed =
    `${roleCode || ""}-${roleName || ""}`;

  const index =
    getHash(seed) %
    DEFAULT_STYLES.length;

  return DEFAULT_STYLES[
    index
  ];
}

export function RoleChip({
  roleCode,
  roleName,
  className,
  size = "sm",
}: RoleChipProps) {
  const label =
    roleName ||
    formatRoleName(
      roleCode,
    );

  const style =
    getRoleStyle(
      roleCode,
      roleName,
    );

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full border font-semibold tracking-tight",
        "shadow-[0_1px_2px_rgba(24,54,111,0.06)]",
        size === "sm"
          ? "min-h-[26px] gap-1.5 px-2.5 text-[11px]"
          : "min-h-[32px] gap-2 px-3.5 text-xs",
        className,
      )}
      style={{
        backgroundColor:
          style.background,
        borderColor:
          style.border,
        color:
          style.text,
      }}
    >
      <span
        className={cn(
          "shrink-0 rounded-full",
          size === "sm"
            ? "size-1.5"
            : "size-2",
        )}
        style={{
          backgroundColor:
            style.dot,
          boxShadow:
            style.dotGlow,
        }}
      />

      <span className="whitespace-nowrap">
        {label}
      </span>
    </span>
  );
}