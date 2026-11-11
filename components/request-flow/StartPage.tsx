"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCatalog } from '@/lib/request-flow/use-catalog';
import { getOpenRequests } from '@/lib/request-flow/api';
import { OpenRequisitionItem, ContractRoute } from '@/lib/request-flow/types';
import { Sparkles, ArrowRight, Clock, Users, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';

export function StartPage() {
  const { routes, loading, error, advisorName } = useCatalog();
  const [openRequests, setOpenRequests] = useState<OpenRequisitionItem[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);

  useEffect(() => {
    let mounted = true;
    getOpenRequests(3)
      .then((data) => {
        if (mounted) setOpenRequests(data);
      })
      .catch(() => {
        if (mounted) setOpenRequests([]);
      })
      .finally(() => {
        if (mounted) setLoadingRequests(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 space-y-12">
      {/* Hero Section */}
      <section className="bg-card border border-border rounded-xl p-6 sm:p-10 shadow-sm relative overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Built-in governance & AI routing</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Expertise on demand
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            Specify what your team needs to achieve. {advisorName} analyses your operational requirement,
            evaluates all seven contractual routes, and routes your request directly to the appropriate approvers.
          </p>
          <div className="pt-2 flex flex-wrap gap-4 items-center">
            <Link
              href="/app/requests/new"
              className="inline-flex items-center justify-center gap-2 px-6 h-[44px] rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span>New request</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/app/requests/routes"
              className="inline-flex items-center justify-center px-5 h-[44px] rounded-lg border border-border bg-background text-foreground font-medium hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Explore contract routes
            </Link>
          </div>
        </div>
      </section>

      {/* Four Moves Section */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">
            From need to hire in four moves
          </h2>
          <p className="text-sm text-muted-foreground">
            A frictionless workflow ensuring workforce compliance, commercial efficiency, and fast delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-lg border border-border bg-card space-y-2">
            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
              1
            </div>
            <h3 className="font-semibold text-foreground">Tell us the need</h3>
            <p className="text-xs text-muted-foreground leading-normal">
              Answer eight guided questions about role scope, duration, speed, and working arrangements.
            </p>
          </div>

          <div className="p-5 rounded-lg border border-border bg-card space-y-2">
            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
              2
            </div>
            <h3 className="font-semibold text-foreground">Get advice</h3>
            <p className="text-xs text-muted-foreground leading-normal">
              {advisorName} matches your need against all 7 DIEZ engagement models and ranks the optimal fits.
            </p>
          </div>

          <div className="p-5 rounded-lg border border-border bg-card space-y-2 relative">
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground font-bold flex items-center justify-center text-sm">
                3
              </div>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                Coming soon
              </span>
            </div>
            <h3 className="font-semibold text-foreground">Track it live</h3>
            <p className="text-xs text-muted-foreground leading-normal">
              Follow real-time multi-stage approval through line management, budget owners, and talent teams.
            </p>
          </div>

          <div className="p-5 rounded-lg border border-border bg-card space-y-2 relative">
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground font-bold flex items-center justify-center text-sm">
                4
              </div>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                Coming soon
              </span>
            </div>
            <h3 className="font-semibold text-foreground">Meet your hire</h3>
            <p className="text-xs text-muted-foreground leading-normal">
              Seamless transition from governance approval directly into onboarding, contracting, and deployment.
            </p>
          </div>
        </div>
      </section>

      {/* Open Requests Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground">My open requests</h2>
          <Link
            href="/app/requests"
            className="text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            View all requests
          </Link>
        </div>

        {loadingRequests ? (
          <div className="p-8 text-center border border-dashed border-border rounded-lg text-sm text-muted-foreground">
            Loading your active requests...
          </div>
        ) : openRequests.length === 0 ? (
          <div className="p-6 border border-dashed border-border rounded-lg text-center space-y-2 bg-card/50">
            <p className="text-sm text-muted-foreground">You currently have no open requests in progress.</p>
            <Link
              href="/app/requests/new"
              className="inline-flex items-center text-sm font-medium text-primary hover:underline"
            >
              Start your first request &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {openRequests.map((req) => (
              <Link
                key={req.id}
                href={`/app/requests/${req.id}`}
                className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors space-y-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-muted-foreground">{req.requisitionNo}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary uppercase">
                    {req.status}
                  </span>
                </div>
                <div className="font-medium text-foreground group-hover:text-primary transition-colors truncate">
                  {req.roleName}
                </div>
                {req.routeName && (
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>{req.routeName}</span>
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Contract Routes Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">Explore contract routes</h2>
            <p className="text-xs text-muted-foreground">
              The allocation model supports seven distinct engagement vehicles.
            </p>
          </div>
          <Link
            href="/app/requests/routes"
            className="text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            Route details &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center border border-dashed border-border rounded-lg text-sm text-muted-foreground">
            Loading contract routes from database...
          </div>
        ) : error ? (
          <div className="p-4 rounded-lg bg-danger/10 text-danger text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {routes.map((route) => (
              <div
                key={route.routeCode}
                className="p-4 rounded-lg border border-border bg-card space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-primary/15 text-primary font-bold text-xs">
                      {route.routeCode}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        route.fundingClass === 'CAPEX'
                          ? 'bg-secondary/15 text-secondary'
                          : 'bg-primary/15 text-primary'
                      }`}
                    >
                      {route.fundingClass}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm text-foreground">{route.routeName}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{route.description}</p>
                </div>
                <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground flex items-center justify-between">
                  <span>{route.startText}</span>
                  <span className="font-medium">{route.commitmentText}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

