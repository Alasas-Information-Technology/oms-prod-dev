import { LayoutGroup, motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import { SidebarTrigger, useSidebar } from "../sidebar";

export function AppSignature() {
    const { state } = useSidebar();

    return (
        <LayoutGroup id="app-signature">
            <motion.div
                layout
                initial={false}
                className="flex items-center h-14 w-full gap-3"
                transition={{
                    layout: {
                        duration: 0.25,
                        ease: [0.4, 0, 0.2, 1],
                    },
                }}
            >
                <AnimatePresence initial={false} mode="popLayout">
                    {state === "collapsed" && (
                        <motion.div
                            key="left-trigger"
                            layoutId="sidebar-trigger"
                            layout
                        >
                            <SidebarTrigger />
                        </motion.div>
                    )}
                </AnimatePresence>

                <motion.div
                    layout
                    layoutId="app-logo"
                    transition={{
                        layout: {
                            duration: 0.25,
                            ease: [0.4, 0, 0.2, 1],
                        },
                    }}
                    style={{
                        originX: "left",

                    }}
                >
                    <a href="/app" className="flex items-center focus-visible:outline-2 focus-visible:outline-ring rounded-xs">
                        <Image
                            src="/c-logo.png"
                            alt="logo"
                            width={80}
                            height={32}
                            priority
                            style={{ width: "auto", height: "auto" }}
                        />
                    </a>
                </motion.div>

                <motion.div layout className="flex-1" />

                <AnimatePresence initial={false} mode="popLayout">
                    {state === "expanded" && (
                        <motion.div
                            key="right-trigger"
                            layoutId="sidebar-trigger"
                            layout
                        >
                            <SidebarTrigger />
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </LayoutGroup>
    );
}