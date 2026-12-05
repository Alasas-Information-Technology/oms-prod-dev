"use client";

import { useConfirm } from "@/hooks/use-confirm";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { createApprovalProcess, getApprovalCatalog, startApprovalDraft } from "@/lib/approval-config/api";
import type { ProcessDetail } from "@/lib/approval-config/types";
import { approvalError, wideDialog } from "./ReviewApprovalDraft";
import { Choice, controlSize } from "./RouteEditorControls";

const generatedCode = (name: string) => {
  const code = name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/_+$/g, "");
  return code && (!/^[A-Z]/.test(code) ? `PROCESS_${code}` : code).slice(0, 40);
};

export function NewApprovalProcess() {
  const confirm = useConfirm();
  const router = useRouter();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [customCode, setCustomCode] = useState<string>();
  const [subjectType, setSubjectType] = useState("");
  const [created, setCreated] = useState<ProcessDetail>();
  const code = customCode ?? generatedCode(name);
  const catalog = useQuery({
    queryKey: ["approval-config", "catalog", "subject-types"],
    queryFn: () => getApprovalCatalog(),
    enabled: open,
    staleTime: Infinity,
    retry: false,
  });
  const create = useMutation({
    mutationFn: async () => {
      const process = created ?? await createApprovalProcess({ name: name.trim(), code, description: description.trim() || null, subjectType });
      setCreated(process);
      return process.draft ? process : startApprovalDraft(process.process.processId, { fromVersionNo: null });
    },
    onSuccess: (detail) => {
      const id = detail.process.processId;
      client.setQueryData(["approval-config", "processes", id], detail);
      void client.invalidateQueries({ queryKey: ["approval-config", "processes"], exact: true, refetchType: "none" });
      setOpen(false);
      router.push(`/app/settings/approvals/${encodeURIComponent(id)}`);
    },
  });
  const reset = () => {
    setOpen(false); setName(""); setDescription(""); setCustomCode(undefined); setSubjectType(""); setCreated(undefined); create.reset();
    if (created) void client.invalidateQueries({ queryKey: ["approval-config", "processes"], exact: true });
  };
  const close = (anchor?: HTMLElement | null) => {
    if (create.isPending) return;
    if (name || description || customCode || subjectType) {
      confirm({ title: "Close the new process dialog?", description: "Your unsaved form entries will be cleared.", confirmLabel: "Close dialog" }, reset)(anchor);
    } else reset();
  };
  const valid = name.trim().length >= 3 && name.trim().length <= 80 && /^[A-Z][A-Z0-9_]{2,39}$/.test(code) && subjectType;
  return <Dialog open={open} onOpenChange={(next) => { if (next) setOpen(true); else close(); }}>
    <DialogTrigger asChild><Button className={controlSize}>New approval process</Button></DialogTrigger>
    <DialogContent className={wideDialog}>
      <DialogHeader><DialogTitle>New approval process</DialogTitle><DialogDescription className="sr-only">Create an approval process and open its draft.</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (valid && !create.isPending) create.mutate(); }}>
        <fieldset className="space-y-4" disabled={create.isPending || Boolean(created)}>
          <div className="space-y-2"><Label htmlFor="approval-name">Name</Label>
            <Input id="approval-name" inputSize="md" value={name} required minLength={3} maxLength={80} onChange={(event) => setName(event.target.value)} className={controlSize} /></div>
          <div className="space-y-2"><p className="text-sm font-semibold">What it approves</p>
            <Choice label="What it approves" value={subjectType} options={(catalog.data?.subjectTypes ?? [])
              .filter(({ hasAdapter }) => hasAdapter).map(({ code, label }) => ({ value: code, label }))} onChange={setSubjectType} />
            {catalog.isPending && <p role="status" className="text-sm">Loading subject types…</p>}
            {catalog.isError && <Button type="button" variant="link" className={controlSize} onClick={() => void catalog.refetch()}>Retry subject types</Button>}
          </div>
          <div className="space-y-2"><Label htmlFor="approval-description">Description (optional)</Label>
            <Textarea id="approval-description" value={description} onChange={(event) => setDescription(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="approval-code">Code</Label>
            <Input id="approval-code" inputSize="md" value={code} pattern="[A-Z][A-Z0-9_]{2,39}" required maxLength={40}
              onChange={(event) => setCustomCode(event.target.value)} className={controlSize} /></div>
        </fieldset>
        {create.isError && <p role="alert" className="text-sm text-destructive">{approvalError(create.error)?.message || "Could not create the approval process."}</p>}
        <DialogFooter><Button type="button" variant="outline" className={controlSize} disabled={create.isPending} onClick={(event) => close(event.currentTarget)}>Cancel</Button>
          <Button type="submit" className={controlSize} disabled={!valid || create.isPending}>{created ? "Retry draft" : "New approval process"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
