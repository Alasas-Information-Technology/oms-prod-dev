import { LeaveApprovalsWorkspace } from "@/components/oms/leave/LeaveApprovalsWorkspace";

import { LeaveWorkspace } from "@/components/oms/leave/LeaveWorkspace";

export default function LeavePage() {
  return <><LeaveWorkspace /><LeaveApprovalsWorkspace mine /></>;
}
