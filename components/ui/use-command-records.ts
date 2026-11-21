"use client";

import { useEffect, useState } from "react";
import { readVendorRecords } from "@/components/oms/vendors/vendor-ui-store";
import { usePermission } from "@/hooks/usePermission";
import { getEmployees } from "@/lib/api/employees";
import { orgUnitsApi } from "@/lib/api/organization";
import { getFilteredNavGroups } from "@/lib/navigation/internal-nav";
import { requestsApi } from "@/lib/requisition/requests-api";
import { listCandidates } from "@/src/lib/demo-data";

export type CommandRecord = {
  id: string;
  category: "People" | "Requests" | "Candidates" | "Vendors" | "Organization";
  title: string;
  detail?: string;
  href: string;
};

type RecordSearch = {
  records: CommandRecord[];
  pending: boolean;
  partialFailure: boolean;
};

const emptySearch: RecordSearch = { records: [], pending: false, partialFailure: false };
const requestTabs = ["IN_PROCESS", "APPROVED", "REJECTED", "REQUIRE_ACTION"] as const;
const pageSize = 8;

export function useCommandRecords(query: string, enabled: boolean): RecordSearch {
  const { user, permissions, isSuperAdmin } = usePermission();
  const userId = user?.userId;
  const term = query.trim();
  const navigation = user ? getFilteredNavGroups({
    userId,
    username: user.username,
    roles: user.roles ?? [],
    permissions,
    scopes: user.scopes,
    isSuperAdmin,
  }).flatMap((group) => group.items) : [];
  const people = navigation.some((item) => item.id === "nav-employees");
  const requests = navigation.some((item) => item.id === "nav-requisitions");
  const candidates = navigation.some((item) => item.id === "nav-candidates");
  const vendors = navigation.some((item) => item.id === "nav-vendors");
  const organization = navigation.some((item) => item.items?.some((child) => child.id === "sub-org"));
  const searchKey = enabled && userId && term.length >= 2 && term.length <= 120 &&
    (people || requests || candidates || vendors || organization)
    ? JSON.stringify([userId, people, requests, candidates, vendors, organization, permissions, user?.scopes, term])
    : "";
  const [snapshot, setSnapshot] = useState<{ key: string; result: RecordSearch }>();

  useEffect(() => {
    if (!searchKey) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(async () => {
      const sources: Promise<CommandRecord[]>[] = [];
      if (people) {
        sources.push(getEmployees({ search: term, pageSize }, signal).then(({ items }) => items.map((person) => ({
          id: person.id,
          category: "People",
          title: person.fullName,
          detail: [person.designation, person.employeeId].filter(Boolean).join(" · "),
          href: `/app/employees/${encodeURIComponent(person.id)}`,
        }))));
      }
      if (requests) {
        // The existing list endpoint returns one status per page. All scope is still restricted by the server.
        for (const tab of requestTabs) {
          sources.push(requestsApi.list({ scope: "all", q: term, tab, pageSize }, signal).then(({ items }) => items.map((request) => ({
            id: request.id,
            category: "Requests",
            title: request.title || request.requestNo,
            detail: request.requestNo,
            href: `/app/requests/${encodeURIComponent(request.id)}`,
          }))));
        }
        // All scope omits drafts. Include matching drafts from the caller's own in-process list.
        sources.push(requestsApi.list({ scope: "mine", q: term, tab: "IN_PROCESS", pageSize }, signal).then(({ items }) =>
          items.filter(({ isDraft }) => isDraft).map((request) => ({
            id: request.id,
            category: "Requests",
            title: request.title || request.requestNo,
            detail: request.requestNo,
            href: `/app/requests/${encodeURIComponent(request.id)}/edit`,
          }))
        ));
      }

      if (organization) {
        sources.push(orgUnitsApi.getUnits({ search: term, pageSize, isActive: true }, signal).then(({ data }) => data
          .filter((unit) => unit.orgUnitId && unit.orgUnitId !== "undefined" && unit.name)
          .map((unit) => ({
            id: unit.orgUnitId,
            category: "Organization",
            title: unit.name,
            detail: unit.code,
            href: `/app/administration/master-data/organization/${encodeURIComponent(unit.orgUnitId)}`,
          }))));
      }

      const results = await Promise.allSettled(sources);
      if (signal.aborted) return;
      const records = new Map<string, CommandRecord>();
      for (const result of results) {
        if (result.status === "fulfilled") {
          for (const record of result.value) records.set(record.href, record);
        }
      }
      const normalizedTerm = term.toLowerCase();
      const matches = (...fields: string[]) => fields.some((field) => field.toLowerCase().includes(normalizedTerm));

      if (candidates) {
        for (const candidate of listCandidates().filter((candidate) => matches(
          candidate.candidateRef,
          candidate.requisitionId,
          candidate.vendorHidden ? candidate.anonymisedRef : candidate.fullName,
        )).slice(0, pageSize)) {
          const params = new URLSearchParams({
            requisitionId: candidate.requisitionId,
            candidate: candidate.candidateRef,
          });
          const href = `/app/candidates?${params}`;
          records.set(href, {
            id: candidate.candidateRef,
            category: "Candidates",
            title: candidate.vendorHidden ? candidate.anonymisedRef : candidate.fullName,
            detail: candidate.requisitionId,
            href,
          });
        }
      }

      if (vendors) {
        for (const vendor of readVendorRecords().filter((vendor) => matches(vendor.name, vendor.code)).slice(0, pageSize)) {
          const href = `/app/vendors/${encodeURIComponent(vendor.id)}`;
          records.set(href, {
            id: vendor.id,
            category: "Vendors",
            title: vendor.name,
            detail: vendor.code,
            href,
          });
        }
      }

      setSnapshot({
        key: searchKey,
        result: {
          records: [...records.values()],
          pending: false,
          partialFailure: results.some(({ status }) => status === "rejected"),
        },
      });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [candidates, organization, people, requests, searchKey, term, vendors]);

  if (!searchKey) return emptySearch;
  return snapshot?.key === searchKey ? snapshot.result : { ...emptySearch, pending: true };
}
