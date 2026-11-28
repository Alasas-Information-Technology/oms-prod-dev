"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { lookupApprovalUsers } from "@/lib/approval-config/api";

export const controlSize = "min-h-11 min-w-11 motion-reduce:transition-none";
export type Option = { value: string; label: string };
export const codeOptions = (options: { code: string; label: string }[]): Option[] =>
  options.map(({ code, label }) => ({ value: code, label }));

export function Choice<T extends string>({ label, value, options, onChange, placeholder }: {
  label: string; value: string; options: { value: T; label: string }[]; onChange: (value: T) => void; placeholder?: string;
}) {
  return (
    <Select value={value} onValueChange={(next) => {
      const option = options.find((item) => item.value === next);
      if (option) onChange(option.value);
    }}>
      <SelectTrigger size="md" aria-label={label} className={`${controlSize} min-w-0 motion-reduce:[&_svg]:transition-none`}>
        <SelectValue placeholder={placeholder ?? label} />
      </SelectTrigger>
      <SelectContent className="motion-reduce:animate-none">
        {options.map((option) => <SelectItem key={option.value} value={option.value} className="min-h-11">{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export function Segments<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup type="single" variant="outline" value={value} role="radiogroup" aria-label={label} className="max-w-full flex-wrap" onValueChange={(next) => {
      const option = options.find((item) => item.value === next);
      if (option) onChange(option.value);
    }}>
      {options.map((option) => <ToggleGroupItem key={option.value} value={option.value} className={controlSize}>{option.label}</ToggleGroupItem>)}
    </ToggleGroup>
  );
}

export function UserLookup({ label, onChange, selectedText, showSelection = true }: {
  label: string; onChange: (value: string, name: string) => void; selectedText?: string; showSelection?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [q, setQuery] = useState("");
  const [chosen, setChosen] = useState("");
  const term = search.trim();
  useEffect(() => {
    const timer = setTimeout(() => setQuery(term), 300);
    return () => clearTimeout(timer);
  }, [term]);
  const users = useQuery({
    queryKey: ["approval-config", "users", q],
    enabled: q.length >= 2 && q === term,
    queryFn: () => lookupApprovalUsers(q),
    retry: false,
  });
  return (
    <div className="min-w-0 space-y-2">
      <Input type="search" inputSize="md" aria-label={label} placeholder={label} value={search}
        onChange={(event) => setSearch(event.target.value)} className={controlSize} />
      {showSelection && (chosen || selectedText) && <p className="text-sm text-muted-foreground">{chosen || selectedText}</p>}
      {term.length >= 2 && q === term && (
        <div aria-live="polite">
          {users.isPending && <p className="text-sm text-muted-foreground">Searching…</p>}
          {users.isError && <Button variant="outline" className={controlSize} onClick={() => void users.refetch()}>Retry</Button>}
          {users.data?.length === 0 && <p className="text-sm text-muted-foreground">No matching people.</p>}
          {Boolean(users.data?.length) && <ul className="max-h-52 overflow-auto rounded-lg border border-border">
            {users.data?.map((user) => <li key={user.userId} className="border-b border-border last:border-0">
              <Button variant="ghost" className={`${controlSize} h-auto w-full justify-start whitespace-normal text-left`} onClick={() => {
                onChange(user.userId, user.displayName);
                setChosen(user.displayName);
                setSearch("");
              }}>{user.displayName}{user.unitName && <span className="font-normal text-muted-foreground">{user.unitName}</span>}</Button>
            </li>)}
          </ul>}
        </div>
      )}
    </div>
  );
}
