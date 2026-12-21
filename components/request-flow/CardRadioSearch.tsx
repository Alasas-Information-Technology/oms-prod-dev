import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import styles from './RequestEditor.module.css';

interface CardRadioSearchProps {
  ariaLabel: string;
  query: string;
  onQueryChange: (query: string) => void;
  layout: 'tools' | 'minimal';
  matchCount: number;
  optionCount: number;
  selectedLabel?: string;
}

export function CardRadioSearch({
  ariaLabel,
  query,
  onQueryChange,
  layout,
  matchCount,
  optionCount,
  selectedLabel,
}: CardRadioSearchProps) {
  const minimal = layout === 'minimal';
  const searchLabel = `Search ${ariaLabel.toLowerCase()} options`;
  const searchField = (
    <div className={minimal ? 'relative min-w-0 mb-2.5' : 'relative min-w-0'}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        aria-label={searchLabel}
        placeholder={searchLabel}
        className={minimal ? 'min-h-10 pl-9 bg-card text-sm' : 'min-h-11 pl-9'}
      />
    </div>
  );

  if (minimal) return searchField;

  return (
    <div className={styles.catalogTools}>
      {searchField}
      <div className={styles.catalogMeta}>
        <span role="status">{query.trim() ? `${matchCount} of ${optionCount}` : matchCount} options</span>
        {selectedLabel !== undefined && <span>Selected: <strong>{selectedLabel}</strong></span>}
      </div>
    </div>
  );
}
