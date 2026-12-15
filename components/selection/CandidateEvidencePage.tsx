"use client";

import { isAxiosError } from "axios";
import { useId, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { changeRatedPillar, getCandidateEvidence, scoreAgain, updateExperienceRelevance } from "@/lib/selection/api";
import type { CandidateEvidenceRead, EvidencePillar } from "@/lib/selection/types";
import { CandidateEvidenceQuotes } from "./CandidateEvidenceQuotes";
import { CandidateExplanation } from "./RankedCandidatesTab";

const primary = "min-h-12 text-secondary-foreground dark:text-primary-foreground";
const percent = (value?: number | null) => value == null ? "Unavailable" : `${value}%`;

function Rating({ pillar, evaluationId, onReload }: { pillar: EvidencePillar; evaluationId: string; onReload: () => Promise<unknown> }) {
  const name = useId();
  const [level, setLevel] = useState(() => pillar.levels?.find(item => item.scorePct === pillar.scorePct)?.level ?? null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const picked = pillar.levels?.find(item => item.level === level);
  const needsReason = Boolean(picked && picked.scorePct !== pillar.aiScorePct);

  async function change() {
    if (!picked || (needsReason && !reason.trim())) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await changeRatedPillar(evaluationId, pillar.pillarCode, { level: picked.level, reason: reason.trim() || undefined });
      await onReload();
      setReason("");
      setSaved(true);
    } catch (failure) {
      const status = isAxiosError(failure) ? failure.response?.status : undefined;
      if (status === 409) {
        await onReload();
        setLevel(null);
        setError("This evaluation changed. The current evaluation has been reloaded. Choose a level again.");
      } else if (status === 422) {
        setError("This level could not be saved. Add a reason and check that the pillar can be rated.");
      } else setError("Couldn’t change this rating. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="space-y-3" onSubmit={event => { event.preventDefault(); if (!busy) void change(); }}>
    <fieldset disabled={busy} className="space-y-2">
      <legend className="font-medium">Choose a level</legend>
      {pillar.levels?.map(item => <label key={item.level} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border px-3 text-sm">
        <input type="radio" className="size-5 accent-primary" name={name} value={item.level} checked={level === item.level} onChange={() => { setLevel(item.level); setSaved(false); }} />
        {item.label} · {item.scorePct}
      </label>)}
      <label className="block text-sm">
        Reason {needsReason ? "(required)" : "(optional)"}
        <Textarea required={needsReason} value={reason} onChange={event => setReason(event.target.value)} />
      </label>
      <Button type="submit" disabled={!picked || picked.scorePct === pillar.scorePct || (needsReason && !reason.trim())} className={primary}>Change</Button>
    </fieldset>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {saved && <p role="status" className="text-sm">Rating changed.</p>}
  </form>;
}

function ExperienceRow({ row, canEdit, suggested, onReload }: {
  row: NonNullable<CandidateEvidenceRead["experience"]>[number]; canEdit: boolean; suggested?: string | null; onReload: () => Promise<unknown>;
}) {
  const [chosen, setChosen] = useState(row.relevanceCode ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function save() {
    if (!row.verificationStatus || !chosen) return;
    setBusy(true);
    setError(false);
    try { await updateExperienceRelevance(row.experienceId, chosen, row.verificationStatus); await onReload(); }
    catch { setError(true); }
    finally { setBusy(false); }
  }
  return <li className="space-y-2 break-words">
    <p><strong><bdi>{row.title}</bdi></strong>{row.employer && <> · <bdi>{row.employer}</bdi></>}</p>
    {(row.startDate || row.endDate || row.years != null) && <p>{[row.startDate, row.endDate, row.years != null ? `${row.years} years` : null].filter(Boolean).join(" · ")}</p>}
    {canEdit && row.verificationStatus ? <div className="flex flex-wrap items-end gap-2">
      <label className="text-sm">Relevance<select value={chosen} onChange={event => setChosen(event.target.value)} className="block min-h-11 max-w-full rounded-md border border-[var(--field-border)] bg-card px-2">
        <option value="">Choose relevance</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option><option value="NONE">None</option>
      </select></label>
      <Button variant="outline" className="min-h-11" disabled={busy || !chosen || chosen === row.relevanceCode} onClick={() => void save()}>Save relevance</Button>
    </div> : row.relevanceText && <p>{row.relevanceText}</p>}
    {(row.suggestedRelevanceText || suggested) && <p className="text-sm text-muted-foreground">{row.suggestedRelevanceText || suggested}</p>}
    {error && <p role="alert">Couldn’t save relevance. Try again.</p>}
  </li>;
}

export function CandidateEvidencePage({ candidateId, caseId }: { candidateId: string; caseId?: string }) {
  const { user } = useAuth();
  const canVerify = Boolean(user?.isSuperAdmin || user?.permissions?.some(p => p === "*" || p === "SELECTION_VERIFY"));
  const evidence = useQuery({ queryKey: ["selection", "evidence", candidateId], queryFn: ({ signal }) => getCandidateEvidence(candidateId, signal), retry: false });
  const data = evidence.data;
  const [scoring, setScoring] = useState(false);
  const [scoreNotice, setScoreNotice] = useState("");
  async function rescore() {
    setScoring(true);
    try { await scoreAgain(candidateId); setScoreNotice("Scoring requested."); await evidence.refetch(); }
    catch { setScoreNotice("Couldn’t start scoring. Try again."); }
    finally { setScoring(false); }
  }

  return <section aria-label="Candidate evidence" className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6">
    <Link href={caseId ? `/app/sourcing/${encodeURIComponent(caseId)}?tab=candidates` : "/app/selection/search"} className="inline-flex min-h-11 items-center underline underline-offset-4">{caseId ? "Back to candidates" : "Back to search"}</Link>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Candidate evidence</h1>{data && <p className="break-words text-muted-foreground"><bdi>{data.candidateRef}</bdi>{data.fullName && <> · <bdi>{data.fullName}</bdi></>}</p>}</div>
      {data && canVerify && <Button className={primary} disabled={scoring} onClick={() => void rescore()}>{scoring ? "Requesting score…" : "Score again"}</Button>}
    </header>
    {scoreNotice && <p role="status">{scoreNotice}</p>}
    {evidence.isPending && <p role="status">Loading evidence…</p>}
    {evidence.isError && <div role="alert" className="space-y-2"><p>Couldn’t load the candidate’s evidence.</p><Button variant="outline" className="min-h-11" onClick={() => void evidence.refetch()}>Try again</Button></div>}
    {data && <>
      {data.card && <CandidateExplanation {...data.card} />}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">CV profile</h2><p className="text-sm text-muted-foreground">From the CV, not checked</p>
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="space-y-2"><h3 className="font-semibold">Credentials</h3><ul className="space-y-2">{data.credentials?.map(row => <li className="break-words text-sm" key={row.credentialId}><bdi>{row.certification?.name ?? row.rawName}</bdi>{row.issuedDate && ` · Issued ${row.issuedDate}`}{row.expiryDate && ` · Expires ${row.expiryDate}`}</li>)}</ul>{!data.credentials?.length && <p>No credentials shown.</p>}</section>
          <section className="space-y-2"><h3 className="font-semibold">Experience</h3><ul className="space-y-3">{data.experience?.map(row => <ExperienceRow key={row.experienceId + ":" + (row.relevanceCode ?? "")} row={row} canEdit={canVerify && Boolean(data.canEdit)} suggested={data.cvScores?.find(pillar => pillar.pillarCode === "EXPR")?.suggestedRelevanceText} onReload={evidence.refetch} />)}</ul>{!data.experience?.length && <p>No experience shown.</p>}</section>
          <section className="space-y-2"><h3 className="font-semibold">Skills</h3><ul className="space-y-2">{data.skills?.map((skill, index) => <li className="break-words text-sm" key={index}><bdi>{skill.name}</bdi>{skill.years != null && ` · ${skill.years} years`}</li>)}</ul>{!data.skills?.length && <p>No skills shown.</p>}</section>
        </div>
      </section>
      {data.flags?.length ? <section className="space-y-2"><h2 className="text-lg font-semibold">Flags</h2><ul className="list-disc ps-5">{data.flags.map((flag, index) => <li className="break-words" key={flag.flagId ?? index}>{flag.text}</li>)}</ul></section> : null}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Scores and evidence</h2>
        {data.cvScores?.map(pillar => <section key={pillar.pillarCode} className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4">
          <h3 className="font-semibold">{pillar.pillarName ?? pillar.name}</h3>
          <div className="space-y-1 text-sm">
            <p>Score used · {percent(pillar.scorePct)}</p>
            {pillar.levels?.length ? <p>AI level · {pillar.aiLevelText ?? pillar.levels.find(level => level.scorePct === pillar.aiScorePct)?.label ?? "Unavailable"} · {percent(pillar.aiScorePct)}</p> : null}
            {pillar.basisText && <p>{pillar.basisText}</p>}
            {pillar.ruleNote && <p>{pillar.ruleNote}</p>}
          </div>
          <CandidateEvidenceQuotes evidence={pillar.evidence} />
          {canVerify && pillar.canChange && data.evaluationId && Boolean(pillar.levels?.length) && <Rating key={data.evaluationId + ":" + pillar.pillarCode} pillar={pillar} evaluationId={data.evaluationId} onReload={evidence.refetch} />}
          {pillar.history?.length ? <section className="space-y-2 border-t border-border pt-3">
            <h4 className="font-medium">Change history</h4>
            <ol className="space-y-2 text-sm">{pillar.history.map((entry, index) => <li className="break-words" key={entry.historyId ?? index}>
              <bdi>{entry.changedByName ?? "Reviewer"}</bdi> · {percent(entry.oldScorePct)} to {percent(entry.newScorePct)} · <time>{entry.changedAt}</time><p>{entry.reason}</p>
            </li>)}</ol>
          </section> : null}
        </section>)}
        {!data.cvScores?.length && <p>No evidence scores are available.</p>}
      </section>
    </>}
  </section>;
}
