import type { CvEvidenceQuote } from "@/lib/selection/types";

function HighlightedText({ quote, words }: { quote: string; words: string[] }) {
  const terms = words.filter(word => word.trim()).sort((a, b) => b.length - a.length);
  if (!terms.length) return quote;
  const escaped = terms.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = quote.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  return parts.map((part, index) => index % 2 ? <mark key={index} className="rounded bg-primary/20 text-foreground">{part}</mark> : part);
}

export function CandidateEvidenceQuotes({ evidence }: { evidence?: CvEvidenceQuote[] }) {
  if (!evidence?.length) return <p>No clear evidence</p>;
  const criteria = new Map<string, CvEvidenceQuote>();
  evidence.forEach((row, index) => {
    const key = row.criterionName || String(index);
    if (!criteria.has(key) || (!criteria.get(key)?.quote && row.quote)) criteria.set(key, row);
  });
  return <ul className="space-y-3">{[...criteria.entries()].map(([key, item]) => <li key={key} className="space-y-1 break-words border-s-2 border-border ps-3">
    {item.criterionName && <p className="font-medium">{item.criterionName}</p>}
    <p>{item.quote ? <HighlightedText quote={item.quote} words={item.highlightWords ?? []} /> : "No clear evidence"}</p>
    {item.sectionText && <p className="text-sm text-muted-foreground">{item.sectionText}</p>}
    {item.sameLineAsText && <p className="text-sm text-muted-foreground">{item.sameLineAsText}</p>}
    {item.skillsOnlyText && <p className="text-sm text-muted-foreground">{item.skillsOnlyText}</p>}
  </li>)}</ul>;
}
