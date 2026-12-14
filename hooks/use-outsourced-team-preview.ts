"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";
import { toast } from "@/components/ui/sonner";

import {
  getOutsourcedOverview,
  getOutsourcedEmployee,
  getOutsourcedCorrections,
  getOutsourcedLeaves,
  decideOutsourcedWork,
  decideOutsourcedCorrection,
  saveOutsourcedRating,
  type Overview,
  type Details,
  type Correction,
  type Leave,
} from "@/lib/api/outsourced-team";

import {
  currentDubaiMonth,
  canViewOutsourcedTeam,
  mapMember,
  mapDetails,
  mapCorrection,
  mapLeave,
  mapDay,
  type WorkDecision,
  type PreviewState,
} from "@/lib/outsourced-team-preview";

export function useOutsourcedTeamPreview(
  employeeId?: string,
  month = currentDubaiMonth(),
) {
  const { user } = useAuth();

  const key =
    user && canViewOutsourcedTeam(user)
      ? `${user.userId}:${user.loginSessionId}:${employeeId ?? "team"}:${month}`
      : null;

  const [data, setData] = useState<{
    key: string;
    overview?: Overview;
    detail?: Details;
    corrections: Correction[];
    leaves: Leave[];
  } | null>(null);

  const [failure, setFailure] = useState<{
    key: string;
    message: string;
  } | null>(null);

  const [busy, setBusy] = useState(false);

  const lock = useRef(false);
  const generation = useRef(0);

  const reload = useCallback(async () => {
    if (!key) return false;

    const gen = ++generation.current;

    setFailure(null);

    try {
      let result;

      if (employeeId) {
        const detail = await getOutsourcedEmployee(
          employeeId,
          month,
        );

        result = {
          key,
          detail,
          corrections: [],
          leaves: [],
        };
      } else {
        const [
          overview,
          corrections,
          leaves,
        ] = await Promise.all([
          getOutsourcedOverview(month),
          getOutsourcedCorrections(),
          getOutsourcedLeaves(month),
        ]);

        result = {
          key,
          overview,
          corrections,
          leaves,
        };
      }

      if (gen !== generation.current) {
        return false;
      }

      setData(result);

      return true;
    } catch (err) {
      if (gen === generation.current) {
        setFailure({
          key,
          message:
            err instanceof Error
              ? err.message
              : String(err),
        });
      }

      return false;
    }
  }, [key, employeeId, month]);

  useEffect(() => {
    void reload();

    return () => {
      generation.current++;
    };
  }, [reload]);

  const current = data?.key === key ? data : null;

  const overview = current?.overview;
  const detail = current?.detail;

  const employees = useMemo(
    () => overview?.employees.map(mapMember) ?? [],
    [overview],
  );

  const employee = useMemo(
    () => detail ? mapDetails(detail) : undefined,
    [detail],
  );

  const reports = useMemo(
    () =>
      detail && employee
        ? detail.days.map(d => mapDay(d, employee))
        : [],
    [detail, employee],
  );

  const state = useMemo<PreviewState>(
    () => ({
      corrections:
        current?.corrections.map(c =>
          mapCorrection(
            c,
            c.employeeId ?? "",
            c.employeeName ?? "Employee",
          ),
        ) ?? [],

      leaves:
        current?.leaves.map(mapLeave) ?? [],

      ratings: Object.fromEntries(
        (detail?.ratings ?? []).map(r => [
          `${detail?.employee.id}:${r.month}`,
          {
            score: r.score,
            comment: r.comment ?? "",
          },
        ]),
      ),
    }),
    [current, detail],
  );

  const run = useCallback(
    async (
      action: () => Promise<unknown>,
      message: string,
    ) => {
      if (lock.current) return false;

      lock.current = true;
      setBusy(true);

      try {
        await action();

        toast.success(message);

        if (!await reload()) {
          toast.error(
            "Saved, but the latest records could not be refreshed. Use Refresh.",
          );
        }

        return true;
      } catch (e) {
        toast.error(
          e instanceof Error
            ? e.message
            : String(e),
        );

        return false;
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [reload],
  );

  const decideCorrection = (
    id: string,
    status: "approved" | "rejected",
    remark: string,
  ) =>
    run(
      () =>
        decideOutsourcedCorrection(
          id,
          status,
          remark,
        ),
      `Correction ${status}.`,
    );

  const work = (
    id: string,
    decision: WorkDecision,
  ) => {
    const day = reports.find(r => r.id === id);

    if (!day || !day.canReviewWork) {
      throw new Error(
        "Work report is not eligible for review.",
      );
    }

    if (decision.amendment === "yes") {
      const reason = decision.amendmentRemark.trim();

      if (!reason) {
        throw new Error(
          "Amendment reason is required.",
        );
      }

      return decideOutsourcedWork(
        day.employeeId,
        day.date,
        {
          amendmentRequired: true,
          amendmentRemarks: reason,
          decision: "inquiry",
        },
      );
    }

    if (
      decision.status !== "accepted" ||
      day.hasPendingCorrection ||
      day.minutes === null
    ) {
      throw new Error(
        "Complete attendance before approving work.",
      );
    }

    return decideOutsourcedWork(
      day.employeeId,
      day.date,
      {
        amendmentRequired: false,

        decision:
          decision.salaryDecision === "recommend"
            ? "recommend_deduction"
            : day.isShort
              ? "no_deduction"
              : "approve",

        managerRemarks: decision.managerRemark,
      },
    );
  };

  const decideWork = (
    id: string,
    decision: WorkDecision,
  ) =>
    run(
      () => work(id, decision),

      decision.amendment === "yes"
        ? "Report sent back to employee for amendment."
        : "Work report decision recorded.",
    );

  const acceptBulk = (ids: string[]) =>
    run(
      async () => {
        let count = 0;
        const errors: string[] = [];

        for (const id of ids) {
          try {
            const day = reports.find(r => r.id === id);

            if (!day || day.isShort) {
              throw new Error(
                "Not eligible for bulk acceptance.",
              );
            }

            await work(id, {
              status: "accepted",
              amendment: "no",
              amendmentRemark: "",
              salaryDecision: "none",
              managerRemark: "",
            });

            count++;
          } catch (e) {
            errors.push(
              `${id.split(":").at(-1)}: ${
                e instanceof Error
                  ? e.message
                  : String(e)
              }`,
            );
          }
        }

        if (errors.length) {
          toast.error(
            `${count}/${ids.length} accepted. ${errors.join("; ")}`,
          );
        } else {
          toast.success(
            `${count} reports accepted.`,
          );
        }
      },
      "Bulk processing finished.",
    );

  const saveRating = (
    id: string,
    m: string,
    score: number,
    comment: string,
  ) =>
    run(
      () =>
        saveOutsourcedRating(
          id,
          m,
          score,
          comment,
        ),
      "Monthly rating saved.",
    );

  return {
    state,
    reports,
    employees,
    employee,
    overview,
    detail,
    busy,

    error:
      failure?.key === key
        ? failure.message
        : null,

    ready:
      !key ||
      !!current ||
      failure?.key === key,

    decideCorrection,
    decideWork,
    acceptBulk,
    saveRating,
    reload,
  };
}