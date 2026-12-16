import type { PlanId } from "./pricing";
import { plans } from "./pricing";

/** Window event fired when a pricing button asks the pilot form to preselect a plan. */
export const PILOT_PLAN_EVENT = "sihr:pilot-plan";

export type PilotPlanChoice = PlanId | "unsure";

export function isPilotPlanChoice(value: unknown): value is PilotPlanChoice {
  return value === "unsure" || plans.some((p) => p.id === value);
}

/** Preselects `plan` in the pilot form (the link itself scrolls to #pilot-form). */
export function requestPilotPlan(plan: PlanId): void {
  window.dispatchEvent(new CustomEvent<PlanId>(PILOT_PLAN_EVENT, { detail: plan }));
}
