"use client";

import * as React from "react";

import {
  ResourceState,
  selfRequest,
  toResourceError,
} from "@/lib/self-service/client";

export function useSelfResource<T>(
  path: "" | "/home" | "/org"
) {
  const [state, setState] =
    React.useState<ResourceState<T>>({
      status: "loading",
    });

  const [revision, setRevision] = React.useState(0);

  React.useEffect(() => {
    const controller = new AbortController();

    setState({ status: "loading" });

    selfRequest<T>(path, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({
            status: "ready",
            data,
          });
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setState(toResourceError<T>(err));
        }
      });

    return () => controller.abort();
  }, [path, revision]);

  return {
    ...state,
    retry: () => setRevision((n) => n + 1),
  };
}