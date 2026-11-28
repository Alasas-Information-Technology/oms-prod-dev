"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { discardApprovalDraft, getApprovalDraftChanges, getApprovalProcess, publishApprovalDraft, saveApprovalDraft, startApprovalDraft } from "@/lib/approval-config/api";
import { invalidateRoutePreview } from "@/lib/approval-config/preview-session";
import type { Definition, ProcessDetail } from "@/lib/approval-config/types";

const conflictText = "This draft was changed in another tab or by another administrator. Reload to see the latest.";

function getFailure(error: unknown) {
  const response = isAxiosError<{ code?: string; message?: string }>(error) ? error.response : undefined;
  const conflict = response?.status === 409 && response.data?.code === "DRAFT_CHANGED";
  return {
    conflict,
    message: conflict ? conflictText : response?.data?.message || (error instanceof Error ? error.message : "Could not save the draft"),
  };
}

export function useApprovalDraft(processId: string, detail?: ProcessDetail, eagerChanges = true, reviewing = false) {
  const client = useQueryClient();
  const detailKey = ["approval-config", "processes", processId];
  const draft = detail?.canManage ? detail.draft : null;
  const revision = draft?.revision;
  const [editVersion, setEditVersion] = useState(0);
  const [pending, setPending] = useState<Definition>();
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<ReturnType<typeof getFailure>>();
  const queued = useRef<Definition | undefined>(undefined);
  const inFlight = useRef<Promise<boolean> | undefined>(undefined);
  const blocked = useRef(false);
  const exclusive = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const changesKey = (value: number | undefined) => ["approval-config", "changes", processId, value];
  const changes = useQuery({
    queryKey: changesKey(revision),
    queryFn: () => getApprovalDraftChanges(processId),
    enabled: revision !== undefined && (eagerChanges || reviewing),
    staleTime: Infinity,
    retry: false,
  });

  const flush = useCallback(function flushDraft(): Promise<boolean> {
    clearTimeout(timer.current);
    if (blocked.current || exclusive.current) return Promise.resolve(false);
    if (inFlight.current) return inFlight.current;
    if (!queued.current) return Promise.resolve(true);

    const key = ["approval-config", "processes", processId];
    const work = async () => {
      setSaving(true);
      setFailure(undefined);
      try {
        while (queued.current) {
          const current = client.getQueryData<ProcessDetail>(key);
          if (!current?.canManage || !current.draft) return false;
          const sent = queued.current;
          const saved = await saveApprovalDraft(processId, { revision: current.draft.revision, definition: sent });
          if (queued.current === sent) {
            queued.current = undefined;
            setPending(undefined);
          }
          // Populate the new revision's change query before the editor subscribes to it.
          const changed = eagerChanges ? client.fetchQuery({
            queryKey: ["approval-config", "changes", processId, saved.revision],
            queryFn: () => getApprovalDraftChanges(processId),
            staleTime: Infinity,
            retry: false,
          }) : undefined;
          client.setQueryData<ProcessDetail>(key, { ...current, draft: { ...current.draft, ...saved } });
          void client.invalidateQueries({ queryKey: ["approval-config", "processes"], exact: true, refetchType: "none" });
          await changed?.catch(() => undefined);
        }
        return true;
      } catch (error) {
        const problem = getFailure(error);
        blocked.current = problem.conflict;
        setFailure(problem);
        return false;
      } finally {
        clearTimeout(timer.current);
        inFlight.current = undefined;
        setSaving(false);
      }
    };
    inFlight.current = Promise.resolve().then(work);
    return inFlight.current;
  }, [client, processId, eagerChanges]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function edit(update: (definition: Definition) => Definition) {
    const current = queued.current ?? client.getQueryData<ProcessDetail>(detailKey)?.draft?.definition;
    if (!draft || !current || blocked.current || exclusive.current) return;
    queued.current = update(current);
    invalidateRoutePreview(processId);
    setEditVersion((version) => version + 1);
    setPending(queued.current);
    setFailure(undefined);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 1500);
  }

  async function replace(action: "start" | "reload" | "discard" | "restore", fromVersionNo?: number) {
    if (exclusive.current || (action !== "reload" && blocked.current)) return false;
    exclusive.current = true;
    setBusy(true);
    clearTimeout(timer.current);
    try {
      await inFlight.current;
      const current = client.getQueryData<ProcessDetail>(detailKey);
      if (!current?.canManage || (action === "discard" && blocked.current)) return false;
      let next = current;
      if (action === "restore") {
        next = await startApprovalDraft(processId, { fromVersionNo: fromVersionNo ?? null, replace: Boolean(current.draft) });
        client.removeQueries({ queryKey: ["approval-config", "changes", processId] });
      } else if (action === "start") {
        const started = await startApprovalDraft(processId, { fromVersionNo: null });
        next = started;
        if (!started.existing && started.draft?.basedOnVersionNo != null) {
          toast.success(`Draft started from version ${started.draft.basedOnVersionNo}.`);
        }
      } else if (action === "reload") {
        next = await getApprovalProcess(processId);
        client.removeQueries({ queryKey: ["approval-config", "changes", processId] });
      } else if (current.draft) {
        await discardApprovalDraft(processId, current.draft.revision);
        next = { ...current, draft: null };
        client.removeQueries({ queryKey: ["approval-config", "changes", processId] });
      }
      invalidateRoutePreview(processId);
      setEditVersion((version) => version + 1);
      queued.current = undefined;
      setPending(undefined);
      setFailure(undefined);
      blocked.current = false;
      client.setQueryData(detailKey, next);
      void client.invalidateQueries({ queryKey: ["approval-config", "processes"], exact: true, refetchType: "none" });
      return true;
    } catch (error) {
      const problem = getFailure(error);
      blocked.current ||= problem.conflict;
      setFailure({ ...problem, conflict: blocked.current });
      return false;
    } finally {
      exclusive.current = false;
      setBusy(false);
    }
  }

  async function publish(note: string) {
    if (!await flush() || exclusive.current || queued.current) throw new Error("Save the draft before publishing.");
    const current = client.getQueryData<ProcessDetail>(detailKey);
    if (!current?.canManage || !current.draft) throw new Error("No draft to publish.");
    exclusive.current = true;
    setBusy(true);
    try {
      const result = await publishApprovalDraft(processId, { revision: current.draft.revision, changeNote: note });
      client.setQueryData<ProcessDetail>(detailKey, { ...current, draft: null });
      invalidateRoutePreview(processId);
      client.removeQueries({ queryKey: ["approval-config", "changes", processId] });
      void client.invalidateQueries({ queryKey: ["approval-config", "processes"], exact: true, refetchType: "none" });
      void client.invalidateQueries({ queryKey: ["approval-config", "versions", processId], exact: true });
      toast.success(`Version ${result.versionNo} published.`);
      try { client.setQueryData(detailKey, await getApprovalProcess(processId)); }
      catch { setFailure({ conflict: false, message: "Published. Could not refresh the live route." }); }
    } finally {
      exclusive.current = false;
      setBusy(false);
    }
  }

  return { draft, editVersion, definition: pending ?? draft?.definition, dirty: Boolean(pending), busy, saving, failure, changes, edit, flush, replace, publish };
}
