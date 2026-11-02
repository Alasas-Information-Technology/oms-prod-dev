import { create } from "zustand";
import { persist } from "zustand/middleware";
import { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import { generateDemoData } from "./dataset";
import { findRequisition, getRequisitionHref, canViewRequisition } from "../mock-service";

export interface RequisitionDemoState {
  requisitions: RequisitionDetail[];
  setRequisitions: (reqs: RequisitionDetail[]) => void;
  updateRequisition: (reqId: string, updates: Partial<RequisitionDetail>) => void;
  addRequisition: (req: RequisitionDetail) => void;
  resetDemoData: () => void;
}

export const useRequisitionDemoStore = create<RequisitionDemoState>()(
  persist(
    (set) => ({
      // Prepopulate with canonical demo dataset so initial render and SSR never see empty state
      requisitions: generateDemoData(),
      
      setRequisitions: (reqs) => set({ requisitions: reqs }),
      
      updateRequisition: (reqId, updates) => set((state) => ({
        requisitions: state.requisitions.map((req) => 
          (req.id === reqId || req.requestId === reqId || req.requestNo === reqId)
            ? { ...req, ...updates }
            : req
        )
      })),
      
      addRequisition: (req) => set((state) => ({
        requisitions: [req, ...state.requisitions]
      })),
      
      resetDemoData: () => set({ requisitions: generateDemoData() }),
    }),
    {
      name: "requisition-store-v2",
      skipHydration: true, // Allow client to trigger hydration to prevent hydration mismatch on dates
      merge: (persistedState: any, currentState) => {
        if (
          !persistedState ||
          !Array.isArray(persistedState.requisitions) ||
          persistedState.requisitions.length === 0
        ) {
          return {
            ...currentState,
            requisitions: generateDemoData(),
          };
        }
        return {
          ...currentState,
          ...persistedState,
        };
      },
    }
  )
);

export const NEXT_PUBLIC_REQUISITION_DEMO = true;

export { findRequisition, getRequisitionHref, canViewRequisition };

