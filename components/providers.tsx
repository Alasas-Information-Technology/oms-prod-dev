"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "./theme-provider";
import { ConfirmProvider } from "@/hooks/use-confirm";
import { TooltipProvider } from "./ui/tooltip";
import { Toaster } from "./ui/sonner";
import { FestivalProvider } from "./festival/FestivalProvider";

export function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 60 * 1000,
                        refetchOnWindowFocus: false,
                        retry: 1,
                    },
                },
            })
    );

    return (
        <QueryClientProvider client={queryClient}>
            <ThemeProvider
                attribute="class"
                defaultTheme="system"
                enableSystem
            >
                <TooltipProvider>
                    <AuthProvider>
                        <FestivalProvider>
                            <ConfirmProvider>
                                {children}
                                <Toaster />
                            </ConfirmProvider>
                        </FestivalProvider>
                    </AuthProvider>
                </TooltipProvider>
            </ThemeProvider>
        </QueryClientProvider>
    );
}