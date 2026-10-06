"use client";

import {
  SGMasterDataWorkspace,
} from "@/components/oms/sg-masters/SGMasterDataWorkspace";

interface GradeMasterWorkspaceProps {
  embedded?: boolean;
}

export function GradeMasterWorkspace({
  embedded = false,
}: GradeMasterWorkspaceProps) {
  return (
    <SGMasterDataWorkspace
      kind="grade"
      embedded={
        embedded
      }
    />
  );
}