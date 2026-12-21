import { useEffect, useRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from 'react';
import { readApiError, searchDesignations } from '@/lib/request-flow/api';
import type { DesignationSummary } from '@/lib/request-flow/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function useJobLevelSearch(onPickDesignation: (designation: DesignationSummary) => void) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<DesignationSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const requestId = useRef(0);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length === 0) return;
    const current = requestId.current + 1;
    requestId.current = current;
    const timer = setTimeout(() => {
      setLoading(true);
      setSearchError(null);
      searchDesignations(trimmed)
        .then((found) => {
          if (requestId.current !== current) return;
          setResults(found);
          setSearched(true);
          setActiveIndex(found.length > 0 ? 0 : -1);
        })
        .catch((error: unknown) => {
          if (requestId.current !== current) return;
          setResults([]);
          setSearched(false);
          setSearchError(readApiError(error).message ?? 'Could not search roles. Try again.');
        })
        .finally(() => {
          if (requestId.current === current) setLoading(false);
        });
    }, 300);
    return () => clearTimeout(timer);
  }, [open, query]);

  function pick(designationOption: DesignationSummary) {
    onPickDesignation(designationOption);
    setOpen(false);
    setQuery('');
    setResults([]);
    setSearched(false);
    setActiveIndex(-1);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      if (results.length > 0) setActiveIndex((current) => (current + 1) % results.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((current) => (current - 1 + results.length) % results.length);
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0 && results[activeIndex]) pick(results[activeIndex]);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value);
    setResults([]);
    setActiveIndex(-1);
    setSearched(false);
    setOpen(true);
  }

  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    if (event.relatedTarget?.getAttribute('role') === 'option') return;
    setOpen(false);
    setQuery('');
  }

  return {
    query, open, results, loading, searched, searchError, activeIndex, pick,
    inputHandlers: {
      onFocus: () => setOpen(true),
      onBlur: handleBlur,
      onChange: handleChange,
      onKeyDown: handleSearchKeyDown,
    },
  };
}

interface JobLevelSearchProps {
  designation: DesignationSummary | null;
  search: ReturnType<typeof useJobLevelSearch>;
}

export function JobLevelSearch({ designation, search }: JobLevelSearchProps) {
  const { query, open, results, loading, searched, searchError, activeIndex, pick, inputHandlers } = search;

  return (
    <>
      <Label htmlFor="job-level-search" className='text-xs font-normal'>Job level</Label>
      <Input
        id="job-level-search"
        data-testid="role-search-input"
        role="combobox"
        aria-expanded={open && query.trim().length > 0}
        aria-controls="job-level-options"
        aria-activedescendant={open && activeIndex >= 0 && results[activeIndex] ? `job-level-${results[activeIndex].id}` : undefined}
        autoComplete="off"
        value={query || (!open ? designation?.name ?? '' : '')}
        placeholder={designation?.name || 'Search job levels'}
        className='min-h-11 md:min-h-9 md:max-h-10 bg-surface text-base md:text-[13px]'
        {...inputHandlers}
      />
      <div id="job-level-options" role="listbox" aria-label="Job levels" hidden={!open || !query.trim()} className="max-h-60 overflow-y-auto rounded-lg border bg-card">
        {results.map((item, index) => (
          <button
            key={item.id}
            id={`job-level-${item.id}`}
            type="button"
            role="option"
            aria-selected={activeIndex === index}
            data-testid="role-option"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => pick(item)}
            className="block min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-muted aria-selected:bg-muted"
          >
            {item.name}
          </button>
        ))}
      </div>
      {open && loading && <p role="status" className="text-sm">Searching…</p>}
      {open && searchError && <p role="alert" className="text-sm text-destructive">{searchError}</p>}
      {open && searched && !loading && results.length === 0 && <p role="status" className="text-xs">
        No matching job levels.
      </p>}
    </>
  );
}
