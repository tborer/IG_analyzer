import type { AuditResult } from './audit-result';
import { parseDbTimestamp } from './dates';

export type PlanItem = {
  // Stable per audit (audit results never change after saving), so progress
  // can be stored against the key alone.
  key: string;
  week: number;
  title: string;
  detail: string | null;
  category: string | null;
};

export const PLAN_WEEKS = 4;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The audit's own plan, or -- for audits saved before the model produced
 * one -- its top actions spread in priority order over the first three
 * weeks, leaving the last for re-checking.
 */
export function buildActionPlan(
  result: Pick<AuditResult, 'actionPlan' | 'topActions'>
): PlanItem[] {
  if (result.actionPlan.length > 0) {
    return result.actionPlan
      .map((item, i) => ({
        key: `p${i}`,
        week: Math.min(PLAN_WEEKS, Math.max(1, Math.round(item.week))),
        title: item.title,
        detail: item.detail || null,
        category: item.category || null,
      }))
      .sort((a, b) => a.week - b.week);
  }
  return result.topActions.map((action, i) => ({
    key: `a${i}`,
    week: 1 + Math.floor((i * 3) / result.topActions.length),
    title: action,
    detail: null,
    category: null,
  }));
}

export type PlanStatus = {
  done: number;
  total: number;
  currentWeek: number;
  readyToReaudit: boolean;
};

export function getPlanStatus(
  items: PlanItem[],
  completedKeys: string[],
  auditCreatedAt: string,
  now: number = Date.now()
): PlanStatus {
  const completed = new Set(completedKeys);
  const done = items.filter((item) => completed.has(item.key)).length;
  const startedMs = parseDbTimestamp(auditCreatedAt).getTime();
  const days = Number.isNaN(startedMs) ? 0 : Math.max(0, Math.floor((now - startedMs) / DAY_MS));
  return {
    done,
    total: items.length,
    currentWeek: Math.min(PLAN_WEEKS, Math.floor(days / 7) + 1),
    readyToReaudit: (items.length > 0 && done === items.length) || days >= PLAN_WEEKS * 7,
  };
}
