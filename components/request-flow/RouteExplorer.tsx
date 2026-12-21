"use client";

import { usePermission } from "@/hooks/usePermission";
import Link from 'next/link';
import { useCatalog } from '@/lib/request-flow/use-catalog';
import { CircleHelp, ArrowLeft, ArrowRight, Layers, AlertCircle, Clock, ShieldCheck, DollarSign, Building } from 'lucide-react';

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useSearchParams } from 'next/navigation';

export function RoutesPanel() {
  const params = useSearchParams();
  return <Sheet defaultOpen={params.get('panel') === 'routes'} onOpenChange={open => {
    if (!open && params.get('panel') === 'routes') {
      const url = new URL(window.location.href);
      url.searchParams.delete('panel');
      window.history.replaceState(window.history.state, '', url);
    }
  }}>
    <SheetTrigger asChild>
      <Button type="button" variant="ghost" size="sm" title="How the 7 routes work" className="bg-transparent text-muted-foreground max-md:size-11 max-md:p-0">
        <CircleHelp aria-hidden="true" />
        <span className="max-md:sr-only">How the 7 routes work</span>
      </Button>
    </SheetTrigger>
    <SheetContent aria-describedby={undefined} className="w-full overflow-y-auto sm:max-w-4xl">
      <SheetTitle className="sr-only">How the 7 routes work</SheetTitle>
      <RouteExplorer />
    </SheetContent>
  </Sheet>;
}

function RouteExplorer() {
  const { can } = usePermission();
  const canCreate = can("REQUISITION_CREATE");
  const { routes, catalog, loading, error } = useCatalog();
  const disabledSet = new Set((catalog?.disabledRoutes ?? []).map((r) => r.toUpperCase()));

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/app/requests"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors mb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to requests</span>
          </Link>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              The allocation model
            </h2>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            DIEZ contracts workforce through seven distinct engagement routes. Each vehicle provides specific commercial, budgetary, and operational advantages.
          </p>
        </div>

        {canCreate && <Link
          href="/app/requests/new"
          className="inline-flex items-center justify-center gap-2 px-6 h-[44px] rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span>Start a request</span>
          <ArrowRight className="w-4 h-4" />
        </Link>}
      </div>

      {loading ? (
        <div className="p-12 text-center border border-dashed border-border rounded-xl text-sm text-muted-foreground">
          Loading allocation routes from database...
        </div>
      ) : error ? (
        <div className="p-4 rounded-lg bg-danger/10 text-danger text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="route-cards-grid">
          {routes.map((route) => {
            const isDisabled = disabledSet.has(route.routeCode.toUpperCase());
            return (
            <div
              key={route.routeCode}
              data-testid={`route-card-${route.routeCode}`}
              aria-disabled={isDisabled || undefined}
              className={`p-6 rounded-xl border bg-card shadow-sm flex flex-col justify-between space-y-6 ${
                isDisabled
                  ? 'border-border/60 bg-muted/40 opacity-60'
                  : 'border-border hover:border-primary/50 transition-all'
              }`}
            >
              <div className="space-y-4">
                {/* Header: Letter & Funding Badge */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      data-testid={`route-code-${route.routeCode}`}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-primary/15 text-primary font-bold text-base"
                    >
                      {route.routeCode}
                    </span>
                    <div>
                      <h2
                        data-testid={`route-name-${route.routeCode}`}
                        className="text-lg font-bold text-foreground"
                      >
                        {route.routeName}
                      </h2>
                      <span className="text-xs text-muted-foreground">
                        {isDisabled ? 'Not available here' : route.spendType}
                      </span>
                    </div>
                  </div>
                  <span
                    data-testid={`route-funding-${route.routeCode}`}
                    className={`text-xs font-bold px-2.5 py-1 rounded-md ${route.fundingClass === 'CAPEX'
                        ? 'bg-secondary/15 text-secondary'
                        : 'bg-primary/15 text-primary'
                      }`}
                  >
                    {route.fundingClass}
                  </span>
                </div>

                {/* Description */}
                <p
                  data-testid={`route-desc-${route.routeCode}`}
                  className="text-sm text-muted-foreground leading-relaxed"
                >
                  {route.description}
                </p>

                {/* Facts Grid */}
                <div className="pt-2 border-t border-border/60 space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>Starts in</span>
                    </span>
                    <span
                      data-testid={`route-start-${route.routeCode}`}
                      className="font-medium text-foreground text-right"
                    >
                      {route.startText}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>Cost model</span>
                    </span>
                    <span
                      data-testid={`route-cost-${route.routeCode}`}
                      className="font-medium text-foreground text-right"
                    >
                      {route.costModel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>Commitment</span>
                    </span>
                    <span
                      data-testid={`route-commitment-${route.routeCode}`}
                      className="font-medium text-foreground text-right"
                    >
                      {route.commitmentText}
                    </span>
                  </div>

                  {route.ownerTeamName && (
                    <div className="flex items-center justify-between py-1">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>Handled by</span>
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {route.ownerTeamName}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2">
                {isDisabled || !canCreate ? (
                  <span
                    aria-disabled="true"
                    className="w-full inline-flex items-center justify-center gap-2 h-[44px] rounded-lg border border-border bg-muted text-muted-foreground font-medium text-sm cursor-not-allowed"
                  >
                    Not available here
                  </span>
                ) : (
                  <Link
                    href={`/app/requests/new?preferredRoute=${route.routeCode}`}
                    className="w-full inline-flex items-center justify-center gap-2 h-[44px] rounded-lg border border-border bg-background hover:bg-muted text-foreground font-medium text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Select {route.routeName}</span>
                  </Link>
                )}
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
