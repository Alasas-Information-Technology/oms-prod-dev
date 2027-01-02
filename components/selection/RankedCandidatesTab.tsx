"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SourcingCvsTab } from "@/components/sourcing/SourcingCvsTab";
import { requestCandidateEvidenceHref, downloadSelection, getCandidateEvidence, getRankedCandidates, getSimilarCandidates } from "@/lib/selection/api";
import type { RankedCandidate } from "@/lib/selection/types";
import { CandidateEvidenceQuotes } from "./CandidateEvidenceQuotes";

const panels = ["Show evidence", "Scores", "Details"] as const;
type Panel = typeof panels[number];

function Points({ heading, points }: { heading: string; points?: string[] }) {
  if (!points?.length) return null;
  return <div><p className="font-medium">{heading}</p><ul className="list-disc space-y-1 ps-5">{points.map((point, index) => <li key={index}>{point}</li>)}</ul></div>;
}

export function CandidateExplanation({ verdict, strengths, gaps }: { verdict?: string | null; strengths?: string[]; gaps?: string[] }) {
  return <div className="space-y-2 break-words text-sm">
    {verdict && <p>{verdict}</p>}
    <div className="grid gap-3 sm:grid-cols-2"><Points heading="Strengths" points={strengths?.slice(0, 3)} /><Points heading="Gaps" points={gaps?.slice(0, 2)} /></div>
  </div>;
}

function CandidateCard({ item, requestId, lineNo }: { item: RankedCandidate; requestId: string; lineNo: number }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const id = useId();
  const similar = useQuery({
    queryKey: ["selection", "similar", item.candidateId],
    queryFn: ({ signal }) => getSimilarCandidates(item.candidateId, signal),
    enabled: panel === "Details",
    retry: false,
  });
  const evidence = useQuery({
    queryKey: ["selection", "card-evidence", item.candidateId],
    queryFn: async ({ signal }) => (await getCandidateEvidence(item.candidateId, signal)).cvScores ?? [],
    enabled: panel === "Show evidence" && !item.pillars?.some(pillar => pillar.evidence?.length),
    retry: false,
  });
  const scoreText = item.cvScore == null ? item.readingText : item.cvScoreText || `${item.cvScore}%`;
  const missing = !item.missingMustHavesText ? [] : typeof item.missingMustHavesText === "string" ? [item.missingMustHavesText] : item.missingMustHavesText;
  const flags = [
    ...missing.map(label => /^missing must-have/i.test(label) ? label : `Missing must-have: ${label}`),
    item.secondLook && "Worth a second look", item.needsReviewText, item.moreSeniorText,
    item.possibleCopy && "Possible copy", ...(item.flags ?? []).map(flag => flag.text),
  ].filter((flag): flag is string => Boolean(flag));
  return <article className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4">
    <div className="flex flex-wrap justify-between gap-2 break-words">
      <div className="min-w-0">
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4" href={requestCandidateEvidenceHref(requestId, item.candidateId, lineNo)} aria-label={`Evidence for ${item.candidateRef}`}><bdi>{item.candidateRef}</bdi></Link>
        <h3 className="text-base font-semibold [overflow-wrap:anywhere]"><bdi>{item.fullName}</bdi></h3>
      </div>
      <div className="min-w-0 space-y-1"><p className="font-semibold">{[scoreText, item.cvScore != null && item.bandText].filter(Boolean).join(" · ")}</p>{item.confidenceText && <p className="text-sm text-muted-foreground">{item.confidenceText}</p>}{item.priority && <Badge variant="outline">Priority (policy)</Badge>}</div>
    </div>
    <CandidateExplanation verdict={item.verdict} strengths={item.strengths} gaps={item.gaps} />
    {flags.length > 0 && <ul className="flex flex-wrap gap-2">{[...new Set(flags)].map(flag => <li key={flag}><Badge className="whitespace-normal" variant="outline">{flag}</Badge></li>)}</ul>}
    <div className="flex flex-wrap gap-2" role="group" aria-label="Candidate card panels">{panels.map((label, index) => <Button
      key={label} type="button" variant="outline" className="min-h-11 px-3 aria-expanded:bg-muted"
      id={id + "-trigger-" + index} aria-expanded={panel === label} aria-controls={id + "-panel-" + index} onClick={() => setPanel(panel === label ? null : label)}
    >{label}</Button>)}</div>
    {panels.map((label, index) => <div key={label} role="region" aria-labelledby={id + "-trigger-" + index} id={id + "-panel-" + index} hidden={panel !== label} className="space-y-3 border-t border-border pt-3 text-sm">
      {panel === label && label === "Show evidence" && (evidence.isFetching ? <p role="status">Loading evidence…</p> : evidence.isError ? <p role="alert">Couldn’t load evidence.</p> : <CandidateEvidenceQuotes evidence={(evidence.data ?? item.pillars ?? []).flatMap(pillar => pillar.evidence ?? [])} />)}
      {panel === label && label === "Scores" && (item.pillars?.length ? <ul className="space-y-3">{item.pillars.map(pillar => <li key={pillar.pillarCode}>
        <p><strong>{pillar.name ?? pillar.pillarName}</strong>{pillar.scorePct != null && ` · ${pillar.scorePct}%`}{pillar.aiScorePct != null && pillar.aiScorePct !== pillar.scorePct && ` · AI ${pillar.aiScorePct}%`}</p>
        {pillar.scorePct != null && <meter min={0} max={100} value={pillar.scorePct} className="w-full" aria-label={pillar.name ?? pillar.pillarName} />}
        <p className="text-muted-foreground">{pillar.basisText ?? (pillar.source === "PANEL" ? "Checked by HR" : "From the CV, not checked")}</p>
      </li>)}</ul> : <p>No scores are available.</p>)}
      {panel === label && label === "Details" && <>
        <Points heading="What could change the rank" points={item.whatIf} />
        {item.aheadOfNextText && <p>{item.aheadOfNextText}</p>}
        <h4 className="font-medium">CVs written most like this one</h4>
        {similar.isPending ? <p role="status">Loading similar CVs…</p> : similar.isError ? <p role="alert">Couldn’t load similar CVs.</p> : similar.data?.length ? <ul className="space-y-2">{similar.data.map(candidate => <li key={candidate.candidateId}>
          <p><bdi>{candidate.candidateRef}</bdi> · <bdi>{candidate.fullName}</bdi></p>
          <p className="text-muted-foreground">{candidate.caseRef} · {candidate.similarityText}{candidate.possibleCopy ? " · Possible copy" : ""}</p>
        </li>)}</ul> : <p>No similar CVs were found.</p>}
      </>}
    </div>)}
  </article>;
}

export function RankedCandidatesTab({ caseId, lineId, requestId, lineNo }: { caseId: string; lineId: string; requestId: string; lineNo: number }) {
  const [choice, setChoice] = useState<"ranked" | "received" | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [notice, setNotice] = useState("");
  const ranked = useQuery({
    queryKey: ["selection", "ranked", caseId],
    queryFn: ({ signal }) => getRankedCandidates(caseId, signal),
    retry: false,
  });
  const items = ranked.data?.items ?? [];
  const view = choice ?? (items.some(row => row.cvScore != null) ? "ranked" : "received");
  const canRank = Boolean(ranked.data);
  async function download(format: "xlsx" | "pdf") {
    setDownloading(true);
    setNotice("");
    try { await downloadSelection(lineId, format); setNotice("Download started."); }
    catch { setNotice("Couldn’t download the ranked list. Try again."); }
    finally { setDownloading(false); }
  }

  return <section aria-label="Candidates" className="min-w-0 space-y-4">
    {ranked.isPending && <p role="status" className="text-sm text-muted-foreground">Checking for ranked CVs…</p>}
    {canRank && <div className="flex flex-wrap gap-2" role="group" aria-label="Candidate order">
      <Button variant="outline" className="min-h-11 whitespace-normal aria-pressed:bg-muted" aria-pressed={view === "ranked"} onClick={() => setChoice("ranked")}>Ranked by the CV scorer</Button>
      <Button variant="outline" className="min-h-11 whitespace-normal aria-pressed:bg-muted" aria-pressed={view === "received"} onClick={() => setChoice("received")}>In order received</Button>
    </div>}
    {view === "received" ? <SourcingCvsTab caseId={caseId} /> : <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Download</span>
        <Button variant="outline" className="min-h-11" disabled={downloading || !lineId} onClick={() => void download("xlsx")}>Excel</Button>
        <Button variant="outline" className="min-h-11" disabled={downloading || !lineId} onClick={() => void download("pdf")}>PDF</Button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {[ranked.data?.aiReadingText, ranked.data?.underReviewText, ranked.data?.gapsText, ranked.data?.aiUnavailableText].filter(Boolean).map((message, index) => <p key={index} role="status" className="text-sm text-muted-foreground">{message}</p>)}
      {items.length ? items.map(item => <CandidateCard key={item.candidateId} item={item} requestId={requestId} lineNo={lineNo} />) : <p>No CVs to display.</p>}
    </div>}
  </section>;
}
