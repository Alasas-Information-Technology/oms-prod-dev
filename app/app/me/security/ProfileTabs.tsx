"use client";

import { Icon } from '@iconify/react';
import { cn } from "@/lib/utils";
import { ProfileTab } from "./profile.types";

interface ProfileTabsProps {
    activeTab: ProfileTab;
    onChange: (tab: ProfileTab) => void;
}

interface TabItem {
    value: ProfileTab;
    label: string;
    icon: React.ReactNode;
}

const PROFILE_TABS: TabItem[] = [
    {
        value: "profile",
        label: "Profile",
        icon: <Icon icon="mdi:account" className="w-4 h-4" />
    },
    {
        value: "sessions",
        label: "Sessions",
        icon: <Icon icon="mdi:monitor" className="w-4 h-4" />
    },
];

export function ProfileTabs({ activeTab, onChange }: ProfileTabsProps) {
    return (
        /* Full-width bottom border as the "track" */
        <div className="border-b border-border">
            <nav className="flex items-end gap-0" role="tablist" aria-label="Account">
                {PROFILE_TABS.map((tab, index) => {
                    const active = tab.value === activeTab;
                    return (
                        <button
                            key={tab.value}
                            role="tab"
                            aria-selected={active}
                            tabIndex={active ? 0 : -1}
                            onKeyDown={event => {
                                const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: PROFILE_TABS.length - 1 }[event.key];
                                if (next === undefined) return;
                                event.preventDefault();
                                const target = (next + PROFILE_TABS.length) % PROFILE_TABS.length;
                                event.currentTarget.parentElement?.querySelectorAll("button")[target]?.focus();
                                onChange(PROFILE_TABS[target].value);
                            }}
                            onClick={() => onChange(tab.value)}
                            className={cn(
                                // base
                                "relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium",
                                "transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-ring cursor-pointer",
                                "whitespace-nowrap",
                                // inactive
                                "text-muted-foreground hover:text-foreground",
                                // active text
                                active && "text-foreground",
                            )}
                        >
                            {tab.icon}
                            {tab.label}

                            {/* Active underline indicator */}
                            <span
                                className={cn(
                                    "absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full",
                                    "transition-opacity duration-150",
                                    active ? "bg-foreground opacity-100" : "opacity-0"
                                )}
                            />
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}