"use client";

import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { listJobFamilies } from "@/lib/kscr/api";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { getFairnessReport } from "@/lib/selection/api";
import type { FairnessDimension, FairnessFilters, FairnessOutcome } from "@/lib/selection/types";
import { getCases } from "@/lib/sourcing/api";

const options: { value: FairnessOutcome; label: string }[] = [
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "INTERVIEWED", label: "Interviewed" },
  { value: "SELECTED", label: "Selected" },
];
const field = "block min-h-11 w-full rounded-md border border-[var(--field-border)] bg-card px-3 text-sm";
const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 });

function Dimension({ title, data }: { title: string; data: FairnessDimension }) {
  return <section className="min-w-0 space-y-2">
    <h2 className="text-lg font-semibold">{title}</h2>
    {data.note && <p className="text-sm text-muted-foreground">{data.note}</p>}
    {data.groups?.length > 0 && <div className="min-w-0 max-w-full overflow-hidden rounded-lg border border-border bg-card focus-within:ring-2 focus-within:ring-ring">
      <Table scrollLabel={`${title} results`} className="min-w-[40rem]"><TableHeader><TableRow>
        {["Group", "Applicants", "Selected", "Rate", "Impact ratio", "Shortfall", "p"].map(label => <TableHead key={label} scope="col">{label}</TableHead>)}
      </TableRow></TableHeader>
      <TableBody>{data.groups.map(group => <TableRow key={group.groupKey} className={group.smallSample ? "bg-muted text-muted-foreground" : undefined}>
        <TableCell className="whitespace-normal">
          <bdi>{group.groupName}</bdi>
          {group.smallSample ? <p className="text-xs">Too few to judge</p> : group.belowFourFifths && <p className="flex items-center gap-1 text-xs font-medium text-destructive"><TriangleAlert aria-hidden="true" className="size-4" />Below four-fifths</p>}
        </TableCell>
        <TableCell>{group.applicants}</TableCell><TableCell>{group.passed}</TableCell>
        <TableCell>{percent.format(group.passRate)}</TableCell>
        <TableCell>{group.ratioToReference == null ? "—" : decimal.format(group.ratioToReference)}</TableCell>
        <TableCell>{group.shortfall}</TableCell>
        <TableCell>{group.fisherPValue == null ? "—" : group.fisherPValue > 0 && group.fisherPValue < 0.001 ? "<0.001" : decimal.format(group.fisherPValue)}</TableCell>
      </TableRow>)}</TableBody></Table>
    </div>}
    {!data.note && !data.groups?.length && <p className="text-sm text-muted-foreground">No applicants in this group.</p>}
  </section>;
}

export default function FairnessPage() {
  const { user, isLoading } = useAuth();
  const allowed = userHasPermission(user?.permissions ?? [], "FAIRNESS_REPORT_VIEW");
  const [scope, setScope] = useState<"lineId" | "jobFamilyId">("lineId");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [outcome, setOutcome] = useState<FairnessOutcome>("SHORTLISTED");
  const [submitted, setSubmitted] = useState<{ filters: FairnessFilters; name: string } | null>(null);

  const cases = useQuery({
    queryKey: ["selection", "fairness-lines", user?.userId, deferredSearch],
    queryFn: ({ signal }) => getCases({ q: deferredSearch || undefined, scope: "all", pageSize: 20 }, signal),
    enabled: allowed && scope === "lineId",
    retry: false,
  });
  const families = useQuery({ queryKey: ["selection", "fairness-families", user?.userId], queryFn: listJobFamilies, enabled: allowed && scope === "jobFamilyId", retry: false });
  const report = useQuery({
    queryKey: ["selection", "fairness", user?.userId, submitted?.filters],
    queryFn: ({ signal }) => getFairnessReport(submitted!.filters, signal),
    enabled: allowed && Boolean(submitted),
    retry: false,
  });

  const choices = scope === "lineId"
    ? (cases.data?.items ?? []).map(line => ({ id: line.lineId, name: `${line.requestNo} · ${line.designation}` }))
    : (families.data ?? []).filter(family => `${family.familyName} ${family.familyCode}`.toLowerCase().includes(deferredSearch.toLowerCase())).map(family => ({ id: family.jobFamilyId, name: family.familyName }));
  const picker = scope === "lineId" ? cases : families;
  const visibleChoices = selected && !choices.some(choice => choice.id === selected.id) ? [selected, ...choices] : choices;

  return <section aria-label="Selection fairness report" className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6">
    <h1 className="text-2xl font-bold">Fairness report</h1>
    {isLoading ? <p role="status">Checking access…</p> : !allowed ? <p role="alert">You don’t have access to the fairness report.</p> : <>
      <form className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={event => {
        event.preventDefault();
        if (!selected || !from || !to || to < from) return;
        const filters = { [scope]: selected.id, from, to, outcome };
        if (JSON.stringify(submitted?.filters) === JSON.stringify(filters)) void report.refetch();
        else setSubmitted({ filters, name: selected.name });
      }}>
        <label className="space-y-1 text-sm">Report by<select className={field} value={scope} onChange={event => {
          setScope(event.target.value === "jobFamilyId" ? "jobFamilyId" : "lineId");
          setSelected(null);
          setSearch("");
        }}><option value="lineId">Requisition line</option><option value="jobFamilyId">Job family</option></select></label>
        <div className="min-w-0 space-y-2 sm:col-span-1 lg:col-span-3">
          <label className="block space-y-1 text-sm">{scope === "lineId" ? "Search lines" : "Search job families"}<Input value={search} onChange={event => setSearch(event.target.value)} className="min-h-11" /></label>
          <label className="block text-sm">{scope === "lineId" ? "Choose a line" : "Choose a job family"}
            <select className={field} required value={selected?.id ?? ""} onChange={event => setSelected(visibleChoices.find(choice => choice.id === event.target.value) ?? null)}>
              <option value="">{picker.isFetching ? "Loading options…" : "Select an option"}</option>
              {visibleChoices.map((choice, index) => <option key={choice.id + ":" + index} value={choice.id}>{choice.name}</option>)}
            </select>
          </label>
          {picker.isError ? <p role="alert">Couldn’t load options.</p> : !picker.isFetching && !visibleChoices.length && <p role="status">No options match your search.</p>}
        </div>
        <label className="space-y-1 text-sm">From<Input type="date" required max={to || undefined} value={from} onChange={event => setFrom(event.target.value)} className="min-h-11" /></label>
        <label className="space-y-1 text-sm">To<Input type="date" required min={from || undefined} value={to} onChange={event => setTo(event.target.value)} className="min-h-11" /></label>
        <label className="space-y-1 text-sm">Outcome<select className={field} value={outcome} onChange={event => setOutcome(options.find(option => option.value === event.target.value)?.value ?? "SHORTLISTED")}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <Button type="submit" className="min-h-12 self-end text-secondary-foreground dark:text-primary-foreground" disabled={!selected || report.isFetching}>Run report</Button>
      </form>
      <aside className="rounded-lg border border-border bg-muted/40 p-4 text-sm">This report is a prompt to look closer, never a verdict. With small groups, one person changes the ratio a lot. Scoring never uses these answers.</aside>
      {report.isFetching && <p role="status">Running report…</p>}
      {report.isError && <p role="alert">Couldn’t run the fairness report. Try again.</p>}
      {report.data && submitted && <div className="min-w-0 space-y-5">
        <p className="break-words text-sm text-muted-foreground"><bdi>{submitted.name}</bdi> · {submitted.filters.from} to {submitted.filters.to} · {options.find(option => option.value === submitted.filters.outcome)?.label}</p>
        {report.data.nationality && <Dimension title="Nationality" data={report.data.nationality} />}
        {report.data.gender && <Dimension title="Gender" data={report.data.gender} />}
        {report.data.ageBand && <Dimension title="Age band" data={report.data.ageBand} />}
        {report.data.excludedByScreening && <p className="text-sm font-medium">Excluded by screening: {report.data.excludedByScreening.total}</p>}
      </div>}
    </>}
  </section>;
}
