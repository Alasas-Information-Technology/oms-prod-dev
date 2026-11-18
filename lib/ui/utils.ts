// Re-export the code-style helpers from components/ui/utils so @/lib/ui/utils stays stable.
export { cn, defaultCn } from "@/components/ui/utils";
// The actual implementation still lives in components/ui/utils.ts; this file is just the
// public alias used by components and providers that import from @/lib/ui/utils.
