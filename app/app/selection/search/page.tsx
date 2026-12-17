"use client";

import { isAxiosError } from "axios";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { requestCandidateEvidenceHref, searchCvMeaning } from "@/lib/selection/api";

export default function MeaningSearchPage() {
  const { user, isLoading } = useAuth();
  const allowed = userHasPermission(user?.permissions ?? [], "SELECTION_TALENT_SEARCH");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const results = useQuery({
    queryKey: ["selection", "meaning", user?.userId, query],
    queryFn: ({ signal }) => searchCvMeaning(query, signal),
    enabled: allowed && Boolean(query),
    retry: false,
    gcTime: 0,
  });
  const unavailable = isAxiosError(results.error) && results.error.response?.status === 503;

  return <section aria-labelledby="meaning-search-title" className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6">
    <h1 id="meaning-search-title" className="text-2xl font-bold">Search CVs by meaning</h1>
    {isLoading ? <p role="status">Checking access…</p> : !allowed ? <p role="alert">You don’t have access to CV search.</p> : <>
      <form className="space-y-2" onSubmit={event => {
        event.preventDefault();
        const search = text.trim();
        if (!search) return;
        if (query === search) void results.refetch();
        else setQuery(search);
      }}>
        <label htmlFor="meaning-query" className="text-sm font-medium">Describe the experience you’re looking for</label>
        <div className="flex flex-wrap gap-2">
          <Input id="meaning-query" value={text} maxLength={2000} aria-describedby="meaning-search-hint" className="min-h-12 min-w-0 flex-1 basis-52" onChange={event => setText(event.target.value)} />
          <Button type="submit" disabled={!text.trim() || results.isFetching} className="min-h-12 text-secondary-foreground dark:text-primary-foreground">Search</Button>
        </div>
        <p id="meaning-search-hint" className="text-sm text-muted-foreground">Try “led ransomware response”.</p>
      </form>
      {results.isFetching && <p role="status">Searching CVs…</p>}
      {results.isError && <p role="alert">{unavailable ? "Search needs the meaning model. Ask the administrator." : "Couldn’t search CVs. Try again."}</p>}
      {results.isSuccess && results.data.length === 0 && <p role="status">No CVs match. Try other words.</p>}
      {results.data && results.data.length > 0 && <ul aria-label="Search results" className="divide-y divide-border rounded-xl border border-border bg-card">
        {results.data.map(item => <li key={item.candidateId}>
          <Link href={item.requestId || item.requisitionId ? requestCandidateEvidenceHref(item.requestId || item.requisitionId!, item.candidateId, item.lineNo) : `/app/go/candidate/${encodeURIComponent(item.candidateId)}`} className="block space-y-1 break-words p-4 hover:bg-muted/40 focus-visible:outline-offset-[-3px]">
            <p className="font-semibold"><bdi>{item.candidateRef}</bdi> · <bdi>{item.fullName}</bdi></p>
            <p className="text-sm text-muted-foreground"><bdi>{item.requestNo}</bdi> · <bdi>{item.designation}</bdi> · {item.stageText}</p>
            <p>{item.line}</p>
            <p className="text-sm text-muted-foreground">{[item.sectionText, item.similarityText].filter(Boolean).join(" · ")}</p>
          </Link>
        </li>)}
      </ul>}
    </>}
  </section>;
}
