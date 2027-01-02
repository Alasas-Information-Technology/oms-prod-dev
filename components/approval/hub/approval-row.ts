import { getSubjectTypeConfig } from "@/lib/approval/subjectTypeRegistry";
import type { HubInstanceRow } from "@/lib/approval/types";

export function canBulkApprove(item: HubInstanceRow) {
  return item.myTask?.allowedActions.includes("APPROVE") === true;
}

export function approvalRowHref(item: HubInstanceRow, review = Boolean(item.myTask)) {
  if (item.subjectType === "LEAVE_REQUEST") {
    return item.myTask
      ? getSubjectTypeConfig(item.subjectType).buildLink!(item.myTask.taskId)
      : "/app/approvals?type=leave&tab=completed";
  }
  const [destination, hash] = item.link.split("#", 2);
  const [path, search] = destination.split("?", 2);
  const params = new URLSearchParams(search);
  if (review) params.set("review", "1");
  else params.delete("review");
  if (item.subjectType === "REQUISITION_LINE" && /^\/app\/requests\/[^/]+\/?$/.test(path)) {
    params.set("lineId", item.subjectId);
  }
  const query = params.toString();
  return path + (query ? `?${query}` : "") + (hash ? `#${hash}` : "");
}
