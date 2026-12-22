'use client';

import { useReducedMotion } from 'motion/react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Amount } from '@/components/oms/budget/Amount';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import styles from '../BudgetStep.module.css';

interface GradeChartDatum {
  name: string;
  minimum: number;
  maximum: number;
}

interface BudgetAnalysisCardProps {
  visible: boolean;
  planningMonths: number;
  reserveMonths?: number | null;
  gradeChartData: GradeChartDatum[];
  fullCostMin: number;
  fullCostMax: number;
}

const compactAed = (value: number) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value);

/** Sidebar summary card comparing estimated min/max grade costs over the planning period. */
export function BudgetAnalysisCard({
  visible,
  planningMonths,
  reserveMonths,
  gradeChartData,
  fullCostMin,
  fullCostMax,
}: BudgetAnalysisCardProps) {
  const reducedMotion = useReducedMotion();

  return (
    <aside className={styles.analysis} aria-label="Budget analysis">
      {visible && (
        <section className={styles.chart} aria-label="Full cost by grade">
          <div className={styles.chartHeader}>
            <h3>Full cost by grade</h3>
            <span>{planningMonths === 1 ? '1 month' : `${planningMonths} months`} · AED</span>
          </div>
          {gradeChartData.length ? (
            <>
              <ChartContainer
                config={{
                  minimum: { label: 'Minimum', color: 'var(--foreground)' },
                  maximum: { label: 'Maximum', color: 'var(--primary)' },
                }}
                className="mt-5 aspect-auto w-full"
                style={{ height: Math.max(180, gradeChartData.length * 72) }}
              >
                <BarChart accessibilityLayer data={gradeChartData} layout="vertical" margin={{ left: 0, right: 12 }}>
                  <CartesianGrid horizontal={false} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tickLine={false}
                    axisLine={false}
                    width={58}
                    tickFormatter={(value: string) => (value.length > 8 ? `${value.slice(0, 7)}…` : value)}
                  />
                  <XAxis type="number" tickFormatter={compactAed} tickLine={false} axisLine={false} tickMargin={8} />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value, name) => (
                          <span>
                            {name === 'minimum' ? 'Minimum' : 'Maximum'}:{' '}
                            {formatFilsToAed(Math.round(Number(value) * 100))}
                          </span>
                        )}
                      />
                    }
                  />
                  <Bar
                    dataKey="minimum"
                    fill="var(--color-minimum)"
                    radius={3}
                    maxBarSize={12}
                    isAnimationActive={reducedMotion === false}
                    animationDuration={350}
                    animationEasing="ease-out"
                  />
                  <Bar
                    dataKey="maximum"
                    fill="var(--color-maximum)"
                    radius={3}
                    maxBarSize={12}
                    isAnimationActive={reducedMotion === false}
                    animationDuration={350}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ChartContainer>
              <div className={styles.legend}>
                <span>Minimum</span>
                <span>Maximum</span>
              </div>
              <dl className={styles.summary} data-testid="full-cost-display">
                <div>
                  <dt>Total minimum</dt>
                  <dd>
                    <Amount value={fullCostMin} useCode />
                  </dd>
                </div>
                <div>
                  <dt>Total maximum</dt>
                  <dd>
                    <Amount value={fullCostMax} useCode />
                  </dd>
                </div>
              </dl>
            </>
          ) : (
            <p className={styles.caption}>Select grades to compare estimated costs.</p>
          )}
          {reserveMonths && reserveMonths < planningMonths ? (
            <p className={styles.caption} data-testid="reserve-cost-notice">
              Allocation reserves {reserveMonths === 1 ? '1 month' : `${reserveMonths} months`} of the full cost.
            </p>
          ) : null}
        </section>
      )}
    </aside>
  );
}
