
export function formatApprovalDate(
  value: string | null | undefined,
): string {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-AE", {
    timeZone: "Asia/Dubai",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function approvalDetailPath(
  instanceId: string,
): string {
  return (
    "/app/approvals/" +
    encodeURIComponent(instanceId)
  );
}

export function approvalActionLabel(
  action: string,
): string {
  const labels: Record<string, string> = {
    APPROVE: "Approve",
    REJECT: "Reject",
    SEND_BACK: "Send Back",
    COMMENT: "Add Comment",
    REASSIGN: "Reassign",
  };

  return labels[action] ??
    action.replaceAll("_", " ");
}

export function readableApprovalStatus(
  status: string,
): string {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

export function friendlyApprovalError(
  error: unknown,
): string {
  if (
    error instanceof Error &&
    error.message
  ) {
    return error.message;
  }

  return "Unable to load approval information.";
}
