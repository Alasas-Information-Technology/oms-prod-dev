
"use client";

import {
  reportAccessDenied,
} from "@/components/oms/self-service/AppContextProvider";

export async function fetchWithAccess(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const response = await fetch(input, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
  });

  if (response.status === 403) {
    reportAccessDenied();
  }

  return response;
}
