"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

export type Option = { value: string; label: string; description?: string; flag?: string; context?: string };
type Common = { label: string; required?: boolean; helperText?: string; errorText?: string; disabled?: boolean; readOnly?: boolean; id?: string };

function Field({ label, required, helperText, errorText, id, children }: Common & { children: React.ReactNode }) {
  const fieldId = id || React.useId();
  const helpId = `${fieldId}-help`;
  const errorId = `${fieldId}-error`;
  const descriptionIds = [helperText && helpId, errorText && errorId].filter(Boolean).join(" ") || undefined;
  return <div className="min-w-0 space-y-1.5">
    <label htmlFor={fieldId} className="block text-sm font-medium text-slate-800">{label}{required && <span className="ml-1 text-rose-700" aria-hidden="true">*</span>}{required && <span className="sr-only"> required</span>}</label>
    {children}
    {errorText ? <p id={errorId} className="text-sm text-rose-700" role="alert">{errorText}</p> : helperText ? <p id={helpId} className="text-sm text-slate-600">{helperText}</p> : null}
    {descriptionIds && <span className="sr-only" data-field-description={fieldId}>{descriptionIds}</span>}
  </div>;
}

const inputClass = "min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none transition focus-visible:border-blue-700 focus-visible:ring-2 focus-visible:ring-blue-700/30 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 read-only:bg-slate-50";
const actionClass = "min-h-11 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-blue-700/50 disabled:cursor-not-allowed disabled:opacity-50";

export function SegmentedChoice({ label, options, value, onChange, required, helperText, errorText, disabled, readOnly, id }: Common & { options: Option[]; value?: string; onChange: (value: string) => void }) {
  const generatedId = React.useId();
  const group = `${id || generatedId}-option`;
  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + options.length) % options.length;
    onChange(options[next].value);
    document.getElementById(`${group}-${next}`)?.focus();
  };
  return <Field {...{ label, required, helperText, errorText, id: id || `${group}-group` }}><div id={`${group}-group`} role="radiogroup" aria-label={label} className="flex min-h-11 flex-wrap gap-2">{options.map((option, index) => <button key={option.value} id={`${group}-${index}`} type="button" role="radio" aria-checked={value === option.value} disabled={disabled || readOnly} tabIndex={value === option.value || (!value && index === 0) ? 0 : -1} onClick={() => onChange(option.value)} onKeyDown={(event) => onKeyDown(event, index)} className={cn(actionClass, "flex-1", value === option.value && "border-blue-700 bg-blue-50 text-blue-900")}>{option.label}</button>)}</div></Field>;
}

export function ChipGroup({ label, options, value, onChange, mode = "single", required, helperText, errorText, disabled, readOnly, id }: Common & { options: Option[]; value?: string | string[]; onChange: (value: string | string[]) => void; mode?: "single" | "multi" }) {
  const generatedId = React.useId();
  const groupId = id || generatedId;
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  const activeIndex = Math.max(0, options.findIndex(option => selected.includes(option.value)));
  return <Field {...{ label, required, helperText, errorText, id: groupId }}><div id={groupId} role={mode === "single" ? "radiogroup" : "group"} aria-label={label} aria-multiselectable={mode === "multi" ? true : undefined} className="flex min-h-11 flex-wrap gap-2">{options.map((option, index) => {
    const checked = selected.includes(option.value);
    const choose = () => mode === "single" ? onChange(option.value) : onChange(checked ? selected.filter(item => item !== option.value) : [...selected, option.value]);
    return <button key={option.value} type="button" id={`${groupId}-${index}`} role={mode === "single" ? "radio" : undefined} aria-checked={mode === "single" ? checked : undefined} aria-pressed={mode === "multi" ? checked : undefined} disabled={disabled || readOnly} tabIndex={mode === "single" ? (checked || (!selected.length && index === 0) ? 0 : -1) : undefined} onClick={choose} onKeyDown={event => { if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) return; event.preventDefault(); const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1; const next = (index + delta + options.length) % options.length; document.getElementById(`${groupId}-${next}`)?.focus(); if (mode === "single") onChange(options[next].value); }} className={cn(actionClass, "rounded-full", checked && "border-blue-700 bg-blue-50 text-blue-900")}>{option.label}</button>;
  })}</div></Field>;
}

export function YesNoSwitch({ label, value, onChange, required, helperText, errorText, disabled, readOnly, id }: Common & { value: boolean | "yes" | "no"; onChange: (value: boolean | "yes" | "no") => void }) {
  const checked = value === true || value === "yes";
  const set = (next: boolean) => onChange(typeof value === "boolean" ? next : next ? "yes" : "no");
  const fieldId = id || React.useId();
  return <Field {...{ label, required, helperText, errorText, id: fieldId }}><button id={fieldId} type="button" role="switch" aria-checked={checked} disabled={disabled || readOnly} onClick={() => set(!checked)} className={cn("flex min-h-11 items-center gap-3 rounded-md px-1 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-blue-700/50 disabled:opacity-60", (disabled || readOnly) && "cursor-not-allowed")}><span className={cn("relative inline-flex h-6 w-11 rounded-full transition-colors", checked ? "bg-blue-800" : "bg-slate-400")}><span className={cn("absolute top-0.5 size-5 rounded-full bg-white transition-transform", checked ? "translate-x-5" : "translate-x-0.5")} /></span><span>{checked ? "Yes" : "No"}</span></button></Field>;
}

export function SearchableCombobox({ label, options, value, onChange, placeholder = "Search or select…", required, helperText, errorText, disabled, readOnly, id }: Common & { options: Option[]; value?: string; onChange: (value: string | null) => void; placeholder?: string }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(-1);
  const fieldId = id || React.useId();
  const listId = `${fieldId}-options`;
  const selected = options.find(option => option.value === value);
  const matches = options.filter(option => `${option.label} ${option.context || ""}`.toLowerCase().includes(query.toLowerCase()));
  React.useEffect(() => { if (open) setActive(matches.length ? 0 : -1); }, [open, query, matches.length]);
  const select = (option?: Option) => { if (!option) return; onChange(option.value); setQuery(""); setOpen(false); };
  return <Field {...{ label, required, helperText, errorText, id: fieldId }}><div className="relative">
    <input id={fieldId} className={inputClass} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined} aria-describedby={[helperText && `${fieldId}-help`, errorText && `${fieldId}-error`].filter(Boolean).join(" ") || undefined} aria-invalid={errorText ? true : undefined} value={open ? query : selected?.label || ""} placeholder={placeholder} disabled={disabled} readOnly={readOnly} onFocus={() => { if (!readOnly) { setOpen(true); setActive(0); } }} onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true); }} onKeyDown={event => {
      if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActive(index => Math.min(index < 0 ? 0 : index + 1, Math.max(matches.length - 1, 0))); }
      else if (event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActive(index => Math.max(index < 0 ? matches.length - 1 : index - 1, 0)); }
      else if (event.key === "Enter" && open) { if (matches[active]) { event.preventDefault(); select(matches[active]); } }
      else if (event.key === "Escape") { setOpen(false); setQuery(""); }
      else if (event.key === "Tab") setOpen(false);
    }} />
    {open && !disabled && !readOnly && <ul id={listId} role="listbox" aria-labelledby={`${fieldId}-label`} className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-md border border-slate-200 bg-white p-1 shadow-lg">{matches.length ? matches.map((option, index) => <li key={option.value} id={`${listId}-${index}`} role="option" aria-selected={value === option.value} className={cn("min-h-11 cursor-pointer rounded px-3 py-2 text-sm", active === index && "bg-blue-50", value === option.value && "font-semibold")} onMouseEnter={() => setActive(index)} onMouseDown={event => event.preventDefault()} onClick={() => select(option)}>{option.flag && <span className="mr-2">{option.flag}</span>}{option.label}{option.context && <span className="block text-xs text-slate-600">{option.context}</span>}</li>) : <li className="px-3 py-2 text-sm text-slate-600">No matches</li>}</ul>}
  </div></Field>;
}

const COUNTRY_OPTIONS: Option[] = [
  { value: "AE", label: "United Arab Emirates", flag: "🇦🇪" }, { value: "IN", label: "India", flag: "🇮🇳" }, { value: "PK", label: "Pakistan", flag: "🇵🇰" }, { value: "PH", label: "Philippines", flag: "🇵🇭" }, { value: "GB", label: "United Kingdom", flag: "🇬🇧" }, { value: "US", label: "United States", flag: "🇺🇸" }, { value: "EG", label: "Egypt", flag: "🇪🇬" }, { value: "SA", label: "Saudi Arabia", flag: "🇸🇦" }, { value: "OTHER", label: "Other" },
];
export function CountryBox(props: Omit<React.ComponentProps<typeof SearchableCombobox>, "options" | "placeholder"> & { countries?: Option[] }) {
  const countries = props.countries || COUNTRY_OPTIONS;
  const ordered = [...countries].sort((a, b) => a.value === "AE" ? -1 : b.value === "AE" ? 1 : 0);
  return <SearchableCombobox {...props} options={ordered} placeholder="Search countries…" />;
}

export function PhoneField({ label, value, onChange, defaultDialCode = "+971", required, helperText, errorText, disabled, readOnly, id }: Common & { value?: string; onChange: (value: string) => void; defaultDialCode?: string }) {
  const fieldId = id || React.useId();
  const knownDialCodes = ["+971", "+91", "+92", "+63", "+44", "+1"];
  const savedDial = knownDialCodes.find(code => (value || "").startsWith(code));
  const [dial, setDial] = React.useState(savedDial || defaultDialCode);
  React.useEffect(() => { if (savedDial && savedDial !== dial) setDial(savedDial); }, [savedDial, dial]);
  const localNumber = value?.startsWith(dial) ? value.slice(dial.length).trimStart() : value || "";
  const describedBy = [helperText && `${fieldId}-help`, errorText && `${fieldId}-error`].filter(Boolean).join(" ") || undefined;
  return <Field {...{ label, required, helperText, errorText, id: fieldId }}><div className="flex gap-2"><select aria-label={`${label} country code`} className={cn(inputClass, "w-28 shrink-0")} value={dial} onChange={event => { const nextDial = event.target.value; setDial(nextDial); if (localNumber) onChange(`${nextDial} ${localNumber}`); }} disabled={disabled || readOnly}><option value="+971">UAE +971</option><option value="+91">India +91</option><option value="+92">Pakistan +92</option><option value="+63">Philippines +63</option><option value="+44">UK +44</option><option value="+1">US +1</option></select><input id={fieldId} type="tel" autoComplete="tel" className={inputClass} aria-describedby={describedBy} aria-invalid={errorText ? true : undefined} value={localNumber} onChange={event => { const digits = event.target.value.replace(/[^0-9 ()-]/g, ""); onChange(digits ? `${dial} ${digits}` : ""); }} disabled={disabled} readOnly={readOnly} placeholder="50 123 4567" /></div></Field>;
}

function relativeDate(value: string, reference = new Date()) {
  const days = Math.round((new Date(`${value}T00:00:00`).getTime() - new Date(reference.getFullYear(), reference.getMonth(), reference.getDate()).getTime()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${Math.abs(days)} days ago`;
}
export function DateField({ label, value, onChange, required, helperText, errorText, disabled, readOnly, id, referenceDate }: Common & { value?: string | Date | null; onChange: (value: string) => void; referenceDate?: Date }) {
  const fieldId = id || React.useId();
  const text = value ? (value instanceof Date ? value.toISOString().slice(0, 10) : value.slice(0, 10)) : "";
  const describedBy = [helperText && `${fieldId}-help`, errorText && `${fieldId}-error`, text && `${fieldId}-relative`].filter(Boolean).join(" ") || undefined;
  return <Field {...{ label, required, helperText, errorText, id: fieldId }}><div><input id={fieldId} type="date" className={inputClass} aria-describedby={describedBy} aria-invalid={errorText ? true : undefined} value={text} onChange={event => onChange(event.target.value)} disabled={disabled} readOnly={readOnly} />{text && <p id={`${fieldId}-relative`} className="mt-1 text-xs text-slate-600" aria-live="polite">{relativeDate(text, referenceDate)}</p>}</div></Field>;
}

export type RangeValue = { start: string; end: string };
export function DateRangeField({ label, value, onChange, presets = [], required, helperText, errorText, disabled, readOnly, id }: Common & { value?: RangeValue; onChange: (value: RangeValue) => void; presets?: { label: string; start?: string; end?: string; months?: number }[] }) {
  const base = value || { start: "", end: "" };
  const apply = (months: number) => { const start = new Date(); const end = new Date(start); end.setMonth(end.getMonth() + months); onChange({ start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) }); };
  const duration = base.start && base.end ? Math.max(0, Math.ceil((new Date(base.end).getTime() - new Date(base.start).getTime()) / 86400000)) : null;
  const fieldId = id || React.useId();
  const describedBy = [helperText && `${fieldId}-help`, errorText && `${fieldId}-error`].filter(Boolean).join(" ") || undefined;
  return <Field {...{ label, required, helperText, errorText, id: fieldId }}><div className="space-y-2"><div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><input id={fieldId} aria-label={`${label} start`} aria-describedby={describedBy} aria-invalid={errorText ? true : undefined} type="date" className={inputClass} value={base.start || ""} disabled={disabled} readOnly={readOnly} onChange={event => onChange({ ...base, start: event.target.value })} /><input id={`${fieldId}-end`} aria-label={`${label} end`} aria-describedby={describedBy} aria-invalid={errorText ? true : undefined} type="date" className={inputClass} value={base.end || ""} disabled={disabled} readOnly={readOnly} onChange={event => onChange({ ...base, end: event.target.value })} /></div><div className="flex flex-wrap gap-2">{presets.map(preset => <button key={preset.label} type="button" className={actionClass} disabled={disabled || readOnly} onClick={() => preset.months ? apply(preset.months) : onChange({ start: preset.start || "", end: preset.end || "" })}>{preset.label}</button>)}</div>{duration !== null && <p className="text-xs text-slate-600" aria-live="polite">Duration: {duration} days</p>}</div></Field>;
}

export function MonthYearField({ label, value, onChange, required, helperText, errorText, disabled, readOnly, id }: Common & { value?: { month: number; year: number } | null; onChange: (value: { month: number; year: number } | null) => void }) {
  const month = value?.month || ""; const year = value?.year || "";
  return <Field {...{ label, required, helperText, errorText, id }}><div className="grid grid-cols-2 gap-2"><select aria-label={`${label} month`} className={inputClass} value={month} disabled={disabled || readOnly} onChange={event => onChange({ month: Number(event.target.value), year: Number(year || new Date().getFullYear()) })}><option value="">Month</option>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2020, i).toLocaleString("en", { month: "long" })}</option>)}</select><input aria-label={`${label} year`} className={inputClass} inputMode="numeric" type="number" min="1900" max="2200" value={year} disabled={disabled} readOnly={readOnly} onChange={event => event.target.value ? onChange({ month: Number(month || 1), year: Number(event.target.value) }) : onChange(null)} /></div></Field>;
}

export function RatingDots({ label, value = 0, onChange, required, helperText, errorText, disabled, readOnly, id }: Common & { value?: number; onChange: (value: number) => void }) {
  const groupId = id || React.useId();
  return <Field {...{ label, required, helperText, errorText, id: groupId }}><div id={groupId} role="radiogroup" aria-label={label} className="flex min-h-11 items-center gap-2">{[1, 2, 3, 4, 5].map(score => <button key={score} id={`${groupId}-${score}`} type="button" role="radio" aria-checked={value === score} aria-label={`${score} of 5`} disabled={disabled || readOnly} tabIndex={value === score || (!value && score === 1) ? 0 : -1} onClick={() => onChange(score)} onKeyDown={event => { if (["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown"].includes(event.key)) { event.preventDefault(); const next = Math.min(5, Math.max(1, score + (event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : -1))); onChange(next); document.getElementById(`${groupId}-${next}`)?.focus(); } }} className={cn("size-10 rounded-full border text-lg outline-none focus-visible:ring-2 focus-visible:ring-blue-700", score <= value ? "border-blue-800 bg-blue-800 text-white" : "border-slate-300 bg-white text-slate-600")}>{score}</button>)}</div></Field>;
}

export function MoneyNumberField({ label, value, onChange, currency = "AED", required, helperText, errorText, disabled, readOnly, id }: Common & { value?: number | string | null; onChange: (value: number | null) => void; currency?: string }) {
  const fieldId = id || React.useId();
  return <Field {...{ label, required, helperText, errorText, id: fieldId }}><div className="relative"><input id={fieldId} type="text" inputMode="decimal" className={cn(inputClass, "pr-16 text-right tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none")} aria-describedby={[helperText && `${fieldId}-help`, errorText && `${fieldId}-error`].filter(Boolean).join(" ") || undefined} aria-invalid={errorText ? true : undefined} value={value ?? ""} disabled={disabled} readOnly={readOnly} onChange={event => { const raw = event.target.value.replace(/[^0-9.,-]/g, "").replace(/,/g, ""); onChange(raw === "" || raw === "-" ? null : Number(raw)); }} /><span className="pointer-events-none absolute right-3 top-3 text-xs text-slate-600">{currency}</span></div></Field>;
}

export function AutoGrowTextarea({ label, value, defaultValue, onChange, required, helperText, errorText, disabled, readOnly, id, maxLength }: Common & { value?: string; defaultValue?: string; onChange: (value: string) => void; maxLength?: number }) {
  const text = value ?? defaultValue ?? "";
  return <Field {...{ label, required, helperText, errorText, id }}><div><textarea id={id || undefined} className={cn(inputClass, "min-h-20 resize-y")} rows={3} value={text} maxLength={maxLength} disabled={disabled} readOnly={readOnly} onChange={event => onChange(event.target.value)} />{maxLength && <p className="text-right text-xs text-slate-600">{text.length}/{maxLength}</p>}</div></Field>;
}

export function FileDropZone({ label, value, onChange, onFilesChange, acceptedTypes = ["application/pdf", "image/jpeg", "image/png"], maxSizeMB = 10, required, helperText, errorText, disabled, readOnly, id }: Common & { value?: File | null; onChange: (file: File | null) => void; onFilesChange?: (files: File[]) => void; acceptedTypes?: string[]; maxSizeMB?: number }) {
  const [files, setFiles] = React.useState<File[]>(value ? [value] : []);
  const [validation, setValidation] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const accept = acceptedTypes.join(",");
  const choose = (selected: FileList | null) => {
    if (!selected) return;
    const next = Array.from(selected);
    const bad = next.find(file => !acceptedTypes.includes(file.type) || file.size > maxSizeMB * 1024 * 1024);
    if (bad) { setValidation(bad.size > maxSizeMB * 1024 * 1024 ? `${bad.name} exceeds ${maxSizeMB} MB.` : `${bad.name} is not an accepted PDF, JPG or PNG.`); return; }
    const combined = [...files, ...next]; setFiles(combined); setValidation(""); onChange(combined[0] || null); onFilesChange?.(combined);
  };
  return <Field {...{ label, required, helperText: validation || errorText || helperText, errorText: validation || errorText, id }}><div><input ref={inputRef} id={id || undefined} className="sr-only" type="file" accept={accept} multiple disabled={disabled || readOnly} onChange={event => choose(event.target.files)} /><button type="button" disabled={disabled || readOnly} onClick={() => inputRef.current?.click()} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); choose(event.dataTransfer.files); }} className={cn(actionClass, "w-full border-dashed text-left")}>Drop files here or browse <span className="text-xs text-slate-600">(PDF, JPG, PNG · max {maxSizeMB} MB each)</span></button>{files.length > 0 && <ul className="mt-2 space-y-2">{files.map((file, index) => <li key={`${file.name}-${file.size}-${index}`} className="flex min-h-11 items-center justify-between rounded border border-slate-200 px-3 py-2 text-sm"><span className="truncate">{file.name} · {(file.size / 1048576).toFixed(1)} MB</span><button type="button" className="text-blue-800 underline" onClick={() => { const rest = files.filter((_, item) => item !== index); setFiles(rest); onChange(rest[0] || null); onFilesChange?.(rest); }}>Remove</button></li>)}</ul>}{files.length > 0 && <p className="mt-1 text-xs text-emerald-800" role="status">Ready · 100%</p>}</div></Field>;
}

export type OrgUnit = { id: string; name: string; parentId?: string; level?: number; path?: string; children?: OrgUnit[]; context?: string };
export function OrgUnitPicker({ label, units, value, onChange, required, helperText, errorText, disabled, readOnly, id }: Common & { units: OrgUnit[]; value?: string; onChange: (value: string | null, unit?: OrgUnit) => void }) {
  const [query, setQuery] = React.useState(""); const [open, setOpen] = React.useState(false);
  const flat = React.useMemo(() => { const output: OrgUnit[] = []; const visit = (node: OrgUnit, parents: string[]) => { const path = [...parents, node.name]; output.push({ ...node, path: node.path || path.join(" › ") }); node.children?.forEach(child => visit(child, path)); }; units.filter(unit => !unit.parentId).forEach(root => visit(root, [])); units.filter(unit => unit.parentId).forEach(unit => { if (!output.some(item => item.id === unit.id)) output.push({ ...unit, path: unit.path || unit.name }); }); return output; }, [units]);
  const selected = flat.find(unit => unit.id === value); const matches = flat.filter(unit => `${unit.name} ${unit.path}`.toLowerCase().includes(query.toLowerCase()));
  return <Field {...{ label, required, helperText: selected?.path || helperText, errorText, id }}><div className="relative"><button id={id || undefined} type="button" className={cn(inputClass, "text-left")} aria-haspopup="listbox" aria-expanded={open} disabled={disabled || readOnly} onClick={() => setOpen(!open)}>{selected?.path || "Search and select an organisation unit"}</button>{open && <div className="absolute z-30 mt-1 w-full rounded-md border border-slate-200 bg-white p-2 shadow-lg"><input autoFocus className={inputClass} aria-label={`Search ${label}`} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Escape") setOpen(false); if (event.key === "Enter" && matches[0]) { onChange(matches[0].id, matches[0]); setOpen(false); } }} /><ul role="listbox" className="mt-1 max-h-56 overflow-auto">{matches.map(unit => <li key={unit.id}><button type="button" role="option" aria-selected={unit.id === value} className="min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-blue-50" onClick={() => { onChange(unit.id, unit); setOpen(false); }}>{unit.path}</button></li>)}</ul></div>}</div></Field>;
}

export function EntityPicker({ label, entities, value, onChange, required, helperText, errorText, disabled, readOnly, id, suggestedValue }: Common & { entities: Option[]; value?: string; onChange: (value: string | null, entity?: Option) => void; suggestedValue?: string }) {
  const options = suggestedValue && !entities.some(option => option.value === suggestedValue) ? [{ value: suggestedValue, label: suggestedValue, context: "Suggested from selected organisation unit" }, ...entities] : entities;
  return <SearchableCombobox {...{ label, options, value, required, helperText, errorText, disabled, readOnly, id, onChange }} placeholder="Search and select…" />;
}
