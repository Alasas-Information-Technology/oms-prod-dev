"use client";

import React, { useEffect, useState } from "react";
import { User, Shield, Users, Building, Briefcase, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface PersonaDefinition {
  id: string;
  name: string;
  roleTitle: string;
  email: string;
  userId: string;
  roles: string[];
  permissions: string[];
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const HUB_PERSONAS: Record<string, PersonaDefinition> = {
  REQUESTER: {
    id: "REQUESTER",
    name: "Ahmed Al Suwaidi",
    roleTitle: "Requester / Employee",
    email: "requester@diez.ae",
    userId: "1053433E-F36B-1410-85ED-009A959FB122",
    roles: ["EMPLOYEE"],
    permissions: ["APPROVAL_VIEW_OWN"],
    description: "Submits draft requisitions; views own submissions and tracked route progress.",
    icon: User,
  },
  SECTION_HEAD: {
    id: "SECTION_HEAD",
    name: "Salma Al Ketbi",
    roleTitle: "Section Head (Recruitment)",
    email: "salma@diez.ae",
    userId: "E3687263-E93A-4965-9F82-8A7510133463",
    roles: ["MANAGER"],
    permissions: ["APPROVAL_VIEW_OWN", "APPROVAL_DESIGN_VIEW"],
    description: "Stage 1 line approver; acts on pending tasks in recruitment section.",
    icon: Users,
  },
  DEPT_HEAD: {
    id: "DEPT_HEAD",
    name: "HR Manager",
    roleTitle: "Department Head (DAFZA HR)",
    email: "hr.manager@diez.ae",
    userId: "1453433E-F36B-1410-85ED-009A959FB122",
    roles: ["MANAGER"],
    permissions: ["APPROVAL_VIEW_OWN", "APPROVAL_DESIGN_VIEW"],
    description: "Stage 2 departmental approver; oversees subordinate unit approvals.",
    icon: Briefcase,
  },
  BU_HEAD: {
    id: "BU_HEAD",
    name: "Mariam Al Mansoori",
    roleTitle: "BU / VP Head (People & Culture)",
    email: "mariam@diez.ae",
    userId: "D005A338-D770-41A6-A698-5AFEFEFCC98C",
    roles: ["EXECUTIVE"],
    permissions: ["APPROVAL_VIEW_OWN", "APPROVAL_DESIGN_VIEW"],
    description: "Executive leader; reviews whole subtree approvals and escalation items.",
    icon: Building,
  },
  ADMINISTRATOR: {
    id: "ADMINISTRATOR",
    name: "System Administrator",
    roleTitle: "Administrator (Design & Management)",
    email: "admin@diez.ae",
    userId: "1053433E-F36B-1410-85ED-009A959FB122",
    roles: ["SUPER_ADMIN", "SYSTEM_ADMIN"],
    permissions: ["APPROVAL_VIEW_OWN", "APPROVAL_VIEW_ALL", "APPROVAL_OVERRIDE", "APPROVAL_DESIGN_VIEW", "APPROVAL_DESIGN_MANAGE"],
    description: "Global oversight; view & configure approval processes, SLAs, versions, and outbox retries.",
    icon: Shield,
  },
};

interface HubPersonaSwitcherProps {
  onPersonaReady?: (persona: PersonaDefinition) => void;
  onPersonaChange: (persona: PersonaDefinition) => void;
}

export function HubPersonaSwitcher({ onPersonaChange, onPersonaReady }: HubPersonaSwitcherProps) {
  const [activePersonaKey, setActivePersonaKey] = useState<string>("ADMINISTRATOR");

  useEffect(() => {
    const saved = localStorage.getItem("diez_active_persona");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.id && HUB_PERSONAS[parsed.id]) {
          setActivePersonaKey(parsed.id);
          onPersonaReady?.(HUB_PERSONAS[parsed.id]);
          return;
        }
      } catch {
        // ignore
      }
    }
    // Default to Administrator initially
    const def = HUB_PERSONAS.ADMINISTRATOR;
    localStorage.setItem("diez_active_persona", JSON.stringify(def));
    onPersonaReady?.(def);
  }, [onPersonaReady]);

  const handleSelect = (key: string) => {
    const p = HUB_PERSONAS[key];
    if (!p) return;
    setActivePersonaKey(key);
    localStorage.setItem("diez_active_persona", JSON.stringify(p));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("diez-persona-changed", { detail: p }));
    }
    onPersonaChange(p);
  };

  const activePersona = HUB_PERSONAS[activePersonaKey] || HUB_PERSONAS.ADMINISTRATOR;
  const ActiveIcon = activePersona.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-11 min-h-[44px] px-3.5 gap-2.5 border-border bg-card hover:bg-muted/80 text-foreground transition-all shadow-xs"
        >
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary">
            <ActiveIcon className="h-3.5 w-3.5" />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-xs font-semibold leading-tight">{activePersona.name}</span>
            <span className="text-[11px] text-muted-foreground leading-tight">{activePersona.roleTitle}</span>
          </div>
          <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 font-medium">
            Persona
          </Badge>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-2 shadow-lg">
        <DropdownMenuLabel className="px-2 py-1.5 text-xs text-muted-foreground uppercase tracking-wider font-semibold">
          Simulate Hub as Persona (§3.1)
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {Object.values(HUB_PERSONAS).map((p) => {
          const PIcon = p.icon;
          const isSelected = p.id === activePersonaKey;
          return (
            <DropdownMenuItem
              key={p.id}
              onClick={() => handleSelect(p.id)}
              className="flex items-start gap-3 p-2.5 rounded-md cursor-pointer hover:bg-muted focus:bg-muted"
            >
              <div
                className={`flex items-center justify-center w-7 h-7 rounded-full shrink-0 mt-0.5 ${
                  isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                <PIcon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium truncate ${isSelected ? "text-primary font-bold" : ""}`}>
                    {p.name}
                  </span>
                  {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                </div>
                <div className="text-[11px] text-muted-foreground font-medium">{p.roleTitle}</div>
                <div className="text-[11px] text-muted-foreground/80 mt-0.5 leading-snug">{p.description}</div>
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
