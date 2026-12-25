import type {
  PermissionId,
  PermissionState,
} from "../hooks/use-permission-check";

export type StepOutcome = "ready" | "pending" | "install_error" | "check_error";

/** The only shapes the desktop app accepts (`fig_desktop/src/onboarding.rs`). */
export type OnboardingMessage =
  | { type: "gate_shown"; missing: PermissionId[] }
  | { type: "gate_changed"; missing: PermissionId[] }
  | { type: "step_attempted"; step: PermissionId; outcome: StepOutcome }
  | { type: "consent"; telemetry: boolean };

/** Reports what the permission gate shows, for onboarding telemetry. */
export function postOnboarding(message: OnboardingMessage) {
  window.ipc?.postMessage?.(`__ec_onboarding__${JSON.stringify(message)}`);
}

/** What a repair attempt led to, from the step's state checked right after it. */
export function stepOutcome(
  state: PermissionState,
  installFailed: boolean,
): StepOutcome {
  if (installFailed) return "install_error";
  if (state === "ready") return "ready";
  if (state === "error") return "check_error";
  return "pending";
}
