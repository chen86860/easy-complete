import { useEffect } from "react";
import { Event as EventNotifications } from "@easy-complete/api-bindings";
import type { DashboardNavigatePayload, Section } from "../types";
import { sectionForPath } from "../utils/section-for-path";

export function useDashboardNavigation(setSection: (section: Section) => void) {
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    setSection(sectionForPath(window.location.pathname));

    EventNotifications.subscribe<DashboardNavigatePayload>(
      "dashboard.navigate",
      (payload) => {
        if (active && payload?.path) {
          window.history.replaceState(null, "", payload.path);
          setSection(sectionForPath(payload.path));
        }

        return { unsubscribe: false };
      },
    )
      ?.then((subscription) => {
        if (!active) {
          subscription.unsubscribe();
        } else {
          unsubscribe = subscription.unsubscribe;
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [setSection]);
}
