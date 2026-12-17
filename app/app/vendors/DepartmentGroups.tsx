"use client";

import { isAxiosError } from "axios";
import { useDeferredValue, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { departmentGroupsKey, findAvailableVendors, getDepartmentGroup, listDepartmentGroups, saveDepartmentGroup, vendorErrors, type VendorChoice } from "@/lib/api/vendor-groups";

function GroupEditor({ id, userId }: { id: string; userId?: string }) {
  const cache = useQueryClient();
  const groupKey = [...departmentGroupsKey, userId, id];
  const read = useQuery({ queryKey: groupKey, queryFn: () => getDepartmentGroup(id), retry: false });
  const [add, setAdd] = useState<VendorChoice[]>([]);
  const [remove, setRemove] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [choices, setChoices] = useState<VendorChoice[]>([]);
  const [ saved, setSaved ] = useState(false);
  const errorsSummary = useRef<HTMLDivElement>(null);
  const deferred = useDeferredValue(search.trim());
  const available = useQuery({
    queryKey: [...groupKey, "available", deferred],
    queryFn: () => findAvailableVendors(id, deferred),
    enabled: open && read.data?.canManage === true,
  });
  const save = useMutation({
    mutationFn: () => saveDepartmentGroup(id, { add: add.map(v => v.vendorId), remove, reason: reason.trim() }),
    onSuccess: data => {
      cache.setQueryData(groupKey, data);
      void cache.invalidateQueries({ queryKey: [...departmentGroupsKey, userId], exact: true });
      void cache.invalidateQueries({ queryKey: [...groupKey, "available"] });
      setAdd([]); setRemove([]); setReason(""); setSaved(true);
    },
    onError: () => requestAnimationFrame(() => errorsSummary.current?.focus()),
  });
  const errors = vendorErrors(save.error);

  if (read.isPending) return <p role="status">Loading vendor group…</p>;
  if (!read.data) return <div role="alert"><p>Couldn’t open this vendor group.</p><Button variant="outline" onClick={() => void read.refetch()}>Try again</Button></div>;
  const { department, vendors, history, canManage } = read.data;
  const dirty = add.length > 0 || remove.length > 0;
  function changeOpen(next: boolean) {
    if (next) { setSearch(""); setChoices([]); }
    setOpen(next);
  }
  return <section aria-labelledby="group-title" className="min-w-0 space-y-5 rounded-xl border bg-card p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="group-title" className="break-words text-xl font-semibold">{department.name}</h2>
      {canManage && <Dialog open={open} onOpenChange={changeOpen}>
        <DialogTrigger asChild><Button variant="outline" className="min-h-11" disabled={save.isPending}>Add vendors</Button></DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Add vendors</DialogTitle><DialogDescription>Choose vendors to add to this department’s group.</DialogDescription></DialogHeader>
          <label htmlFor="available-vendors">Search vendors</label>
          <Input id="available-vendors" className="min-h-11" value={search} onChange={event => setSearch(event.target.value)} />
          <div className="max-h-[40dvh] overflow-y-auto">
            {available.isPending ? <p role="status">Loading vendors…</p> : available.isError ? <p role="alert">Couldn’t load available vendors.</p> : !available.data?.length ? <p>No vendors found.</p> : available.data.filter(v => !add.some(item => item.vendorId === v.vendorId)).map(vendor => <label key={vendor.vendorId} className="flex min-h-11 items-center gap-3 border-b p-2 text-sm">
              <input type="checkbox" className="size-4 accent-primary" checked={choices.some(v => v.vendorId === vendor.vendorId)} onChange={event => setChoices(event.target.checked ? [...choices, vendor] : choices.filter(v => v.vendorId !== vendor.vendorId))} />
              <span className="min-w-0 break-words"><bdi>{vendor.name}</bdi> · <bdi>{vendor.code}</bdi>{!vendor.eligible && vendor.reasonText && <span className="block text-muted-foreground">Can’t be picked: {vendor.reasonText}</span>}</span>
            </label>)}
          </div>
          <Button className="min-h-12 text-secondary dark:text-primary-foreground" disabled={!choices.length} onClick={() => { setAdd([...add, ...choices]); setSaved(false); setOpen(false); }}>Add selected ({choices.length})</Button>
        </DialogContent>
      </Dialog>}
    </header>
    {save.isError && <div role="alert" tabIndex={-1} ref={errorsSummary} className="rounded-lg border border-destructive p-3 text-sm">
      <p>Couldn’t save the vendor group.</p>
      {errors.map((error, i) => <p key={i}>{error.vendorId ? <a href={`#vendor-${error.vendorId}`} className="underline">{error.message}</a> : error.message}</p>)}
    </div>}
    {saved && <p role="status">Vendor group saved.</p>}
    {!vendors.length && !add.length && <p>No vendors yet. Section heads in this department can&apos;t pick vendors until some are added.</p>}
    <ul className="divide-y">
      {[...vendors, ...add].map(vendor => {
        const pendingAdd = add.some(v => v.vendorId === vendor.vendorId);
        const pendingRemove = remove.includes(vendor.vendorId);
        return <li key={vendor.vendorId} id={`vendor-${vendor.vendorId}`} tabIndex={-1} className="flex flex-wrap items-start justify-between gap-2 py-3">
          <div className="min-w-0 break-words">
            <p className="font-medium"><bdi>{vendor.name}</bdi></p>
            <p className="text-sm text-muted-foreground"><bdi>{vendor.code}</bdi>{["accreditationText" in vendor ? vendor.accreditationText : null, vendor.licenceText].filter(Boolean).map((value, i) => <span key={i}> · {String(value)}</span>)}</p>
            {!vendor.eligible && vendor.reasonText && <p className="text-sm">Can’t be picked: {vendor.reasonText}</p>}
            {pendingAdd && <p className="text-sm">To be added</p>}{pendingRemove && <p className="text-sm">To be removed</p>}
            {errors.filter(e => e.vendorId === vendor.vendorId).map((error, i) => <p className="text-sm text-destructive" key={i}>{error.message}</p>)}
          </div>
          {canManage && <Button variant="outline" className="min-h-11" disabled={save.isPending} onClick={() => {
            setSaved(false);
            if (pendingAdd) setAdd(add.filter(v => v.vendorId !== vendor.vendorId));
            else setRemove(pendingRemove ? remove.filter(v => v !== vendor.vendorId) : [...remove, vendor.vendorId]);
          }}>{pendingRemove ? "Undo removal" : "Remove"}</Button>}
        </li>;
      })}
    </ul>
    {canManage && <form className="space-y-2 border-t pt-4" onSubmit={event => { event.preventDefault(); if (dirty && reason.trim()) save.mutate(); }}>
      <label htmlFor="vendor-change-reason" className="font-medium">Reason</label>
      <Textarea id="vendor-change-reason" required disabled={save.isPending} value={reason} onChange={event => setReason(event.target.value)} />
      <Button type="submit" className="min-h-12 text-secondary dark:text-primary-foreground" disabled={!dirty || !reason.trim() || save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
    </form>}
    <section className="space-y-3 border-t pt-4">
      <h3 className="text-lg font-semibold">History</h3>
      {!history.length ? <p className="text-sm text-muted-foreground">No changes recorded.</p> : <ol className="divide-y">{history.map((entry, i) => <li className="break-words py-3 text-sm" key={i}>
        <p className="font-medium">{entry.action === "ADDED" ? "Added" : "Removed"} <bdi>{entry.vendorName}</bdi></p>
        <p className="text-muted-foreground"><bdi>{entry.by}</bdi> · {entry.atText}</p><p>{entry.reason}</p>
      </li>)}</ol>}
    </section>
  </section>;
}

export default function DepartmentVendorsPage() {
  const { user } = useAuth();
  const list = useQuery({ queryKey: [...departmentGroupsKey, user?.userId], queryFn: listDepartmentGroups, staleTime: 30000, enabled: Boolean(user), retry: false });
  const [chosen, setChosen] = useState<string>();
  const selected = chosen ?? list.data?.[0]?.orgUnitId;
  return <div className="mx-auto w-full max-w-7xl space-y-4 p-4 sm:p-6">
    <h1 className="text-2xl font-semibold">Department vendors</h1>
    {list.isPending ? <p role="status">Loading departments…</p> : list.isError ? <p role="alert">{isAxiosError(list.error) && list.error.response?.status === 403 ? "You don’t have access to department vendors." : "Couldn’t load departments."}</p> : !list.data?.length ? <p>No department groups are available.</p> : <div className="grid items-start gap-4 md:grid-cols-[minmax(12rem,1fr)_minmax(0,3fr)]">
      <nav aria-label="Departments" className="divide-y rounded-xl border bg-card">
        {list.data.map(item => <button key={item.orgUnitId} type="button" aria-current={item.orgUnitId === selected} onClick={() => setChosen(item.orgUnitId)} className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-muted aria-[current=true]:bg-muted aria-[current=true]:font-semibold">
          <bdi className="min-w-0 break-words">{item.name}</bdi><span className="shrink-0 tabular-nums text-muted-foreground">{item.vendorCount}</span>
        </button>)}
      </nav>
      {selected && <GroupEditor key={selected} id={selected} userId={user?.userId} />}
    </div>}
  </div>;
}
