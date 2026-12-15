import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type RequestVendors as VendorData, type RequestVendorSummary, type VendorSelection, vendorSelectionFrom } from "@/lib/request-flow/vendors";
import { vendorErrors } from "@/lib/api/vendor-groups";

export function RequestVendorNames({ vendors }: { vendors?: RequestVendorSummary | null }) {
  if (!vendors || (!vendors.names.length && !vendors.ignoredText)) return null;
  return <div className="min-w-0 space-y-1 break-words text-sm">
    {vendors.names.length > 0 && <p><strong>Vendors:</strong> {vendors.names.map((name, index) => <bdi key={index}>{index > 0 && ", "}{name}</bdi>)}</p>}
    {vendors.singleSourceReason && <p><strong>Why only one vendor?</strong> {vendors.singleSourceReason}</p>}
    {vendors.ignoredText && <p>{vendors.ignoredText}</p>}
  </div>;
}

export function RequestVendorsPanel({ data, selection, error, loading, unavailable, onRetry, onChange }: {
  data?: VendorData;
  selection?: VendorSelection;
  error?: unknown;
  loading: boolean;
  unavailable: boolean;
  onRetry: () => void;
  onChange: (input: VendorSelection) => void;
}) {
  const selected = selection ?? (data && vendorSelectionFrom(data));
  const errors = vendorErrors(error);
  const reasonErrors = errors.filter(e => e.code === "SINGLE_SOURCE_REASON_REQUIRED");
  const checkout = data && [...new Map([...data.chosen, ...data.available].map(vendor => [vendor.vendorId, vendor])).values()];
  return <section id="request-vendor-selection" tabIndex={-1} aria-labelledby="request-vendors-title" className="min-w-0 space-y-4 rounded-xl border bg-card p-4 sm:p-5">
    <header className="space-y-1">
      <h2 id="request-vendors-title" className="text-lg font-semibold">Vendors for this request</h2>
      <p className="text-sm text-muted-foreground">These vendors receive the request when it is approved. You can only pick vendors your department works with.</p>
    </header>
    {loading && <p role="status">Loading vendors…</p>}
    {unavailable && <div role="alert" className="space-y-2"><p>Couldn’t load vendors for this request.</p><Button type="button" variant="outline" className="min-h-11" onClick={onRetry}>Try again</Button></div>}
    {error != null && <div role="alert" className="space-y-1 text-sm">
      <p>Couldn’t save the vendor selection.</p>
      {errors.map((item, i) => <p key={i}>
        {item.vendorId || item.code === "SINGLE_SOURCE_REASON_REQUIRED" ? <a className="underline" href={item.vendorId ? `#request-vendor-${item.vendorId}` : "#vendor-reason"}>{item.message}</a> : item.message}
      </p>)}
    </div>}
    {data && selected && checkout && <>
      {!data.department ? <p>{data.emptyText || "Your unit isn't under a department, so no vendors can be picked. Ask the system administrator."}</p>
        : !checkout.length && !data.unavailable.length ? <p>{data.emptyText || "No vendors yet. Section heads in this department can't pick vendors until some are added."} Ask Procurement or your department head.</p>
        : <>
          <p role="status" className="text-sm font-medium">{selected.vendorIds.length} of at most {data.maxVendors}</p>
          <fieldset className="divide-y" disabled={!data.editable}>
            <legend className="sr-only">Pick vendors</legend>
            {checkout.map(vendor => {
              const checked = selected.vendorIds.includes(vendor.vendorId);
              const messages = errors.filter(item => item.vendorId === vendor.vendorId);
              return <div key={vendor.vendorId} className="py-1">
                <label className="flex min-h-11 items-center gap-3">
                  <input id={`request-vendor-${vendor.vendorId}`} type="checkbox" checked={checked} aria-invalid={messages.length ? true : undefined} aria-describedby={messages.length ? `request-vendor-error-${vendor.vendorId}` : undefined} disabled={!checked && (!vendor.eligible || selected.vendorIds.length >= data.maxVendors)}
                    className="size-4 shrink-0 accent-primary" onChange={() => onChange({ ...selected, vendorIds: checked ? selected.vendorIds.filter(id => id !== vendor.vendorId) : [...selected.vendorIds, vendor.vendorId] })} />
                  <span className="min-w-0 break-words"><bdi>{vendor.name}</bdi><span className="block text-sm text-muted-foreground"><bdi>{vendor.code}</bdi>{vendor.licenceText && ` · ${vendor.licenceText}`}</span></span>
                </label>
                {messages.length > 0 && <p className="text-sm text-destructive" id={`request-vendor-error-${vendor.vendorId}`}>{messages.map(item => item.message).join(" ")}</p>}
              </div>;
            })}
          </fieldset>
          {data.unavailable.length > 0 && <details className="border-t">
            <summary className="min-h-11 cursor-pointer py-3 font-medium">Can&apos;t be picked ({data.unavailable.length})</summary>
            <ul className="space-y-2 text-sm">{data.unavailable.map(vendor => <li className="break-words" key={vendor.vendorId}><bdi>{vendor.name}</bdi> · {vendor.reasonText}</li>)}</ul>
          </details>}
          {selected.vendorIds.length === 1 && <div className="space-y-2">
            <label htmlFor="vendor-reason" className="font-medium">Why only one vendor?</label>
            <Textarea id="vendor-reason" disabled={!data.editable} required minLength={10} maxLength={300} aria-invalid={reasonErrors.length ? true : undefined}
              aria-describedby="vendor-reason-hint" value={selected.singleSourceReason ?? ""} onChange={event => onChange({ ...selected, singleSourceReason: event.target.value })} />
            <p id="vendor-reason-hint" className="text-sm text-muted-foreground">{reasonErrors.map(item => item.message).join(" ") || "Use 10 to 300 characters."}</p>
          </div>}
        </>}
    </>}
  </section>;
}
