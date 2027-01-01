import { useCallback, useEffect, useRef } from "react";
import type { PermissionId, PermissionStatus } from "./use-permission-check";
import { postOnboarding } from "../utils/onboarding-telemetry";

/**
 * Tells the desktop app what the permission gate shows, so onboarding telemetry can see users
 * who get stuck on it, and when the user has seen its telemetry toggle. A fresh install holds
 * every event until then (`fig_desktop/src/onboarding.rs`).
 */
export function useGateTelemetry({
  permissions,
  ready,
  checking,
  telemetryEnabled,
}: {
  permissions: PermissionStatus[];
  ready: boolean;
  checking: boolean;
  telemetryEnabled: boolean;
}) {
  const reported = useRef<string | null>(null);
  const consented = useRef(false);
  const telemetryRef = useRef(telemetryEnabled);
  telemetryRef.current = telemetryEnabled;

  // The rows the gate is waiting on, as PermissionGate decides it. "Checking" is skipped:
  // the gate shows a spinner then, not the rows.
  const missing: PermissionId[] = permissions
    .filter((p) => !p.optional && p.state !== "ready")
    .map((p) => p.id);
  const missingKey = ready || checking ? null : missing.join(",");

  /** Call on any action the user takes on the gate. */
  const consent = useCallback(() => {
    if (consented.current) return;
    consented.current = true;
    postOnboarding({ type: "consent", telemetry: telemetryRef.current });
  }, []);

  // Syncs the native gate state; the development dashboard never shows the gate.
  useEffect(() => {
    if (import.meta.env.DEV) return;

    if (ready) {
      if (reported.current !== null) {
        postOnboarding({ type: "gate_changed", missing: [] });
        reported.current = "";
      }
      // Passing the gate counts as having seen its toggle, as it always has.
      consent();
      return;
    }

    if (missingKey === null || missingKey === reported.current) return;
    const ids = missingKey.split(",") as PermissionId[];
    postOnboarding(
      // "" means the gate passed earlier; showing it again is a new gate.
      reported.current === null || reported.current === ""
        ? { type: "gate_shown", missing: ids }
        : { type: "gate_changed", missing: ids },
    );
    reported.current = missingKey;
  }, [ready, missingKey, consent]);

  return consent;
}
