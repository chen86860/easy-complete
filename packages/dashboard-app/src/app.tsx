import { useState } from "react";
import {
  settingOrDefault,
  SETTINGS,
} from "@easy-complete/api-bindings-wrappers";
import { DashboardContent } from "./components/dashboard-content";
import { DashboardWindowChrome } from "./components/dashboard-window-chrome";
import { PermissionGate } from "./components/permission-gate";
import { Sidebar } from "./components/sidebar";
import { useDashboardNavigation } from "./hooks/use-dashboard-navigation";
import { useDashboardSettings } from "./hooks/use-dashboard-settings";
import { useDashboardShortcuts } from "./hooks/use-dashboard-shortcuts";
import { useGateTelemetry } from "./hooks/use-gate-telemetry";
import { usePermissionCheck } from "./hooks/use-permission-check";
import { useWindowFocus } from "./hooks/use-window-focus";
import type { Section } from "./types";

export default function App() {
  const { settings, saving, set } = useDashboardSettings();
  const permissionCheck = usePermissionCheck();
  const [section, setSection] = useState<Section>("general");

  useDashboardShortcuts();
  useDashboardNavigation(setSection);
  useWindowFocus();

  const telemetryEnabled = settingOrDefault<boolean>(
    settings,
    SETTINGS.TELEMETRY_ENABLED,
  );
  // A fresh install queues telemetry until the user has seen the gate's telemetry toggle:
  // acting on the gate or passing it releases the queue.
  const consent = useGateTelemetry({
    permissions: permissionCheck.permissions,
    ready: permissionCheck.ready,
    checking: permissionCheck.checking,
    telemetryEnabled,
  });

  return (
    <div className="relative flex h-screen select-none overflow-hidden bg-transparent font-sans text-(--ds-label) accent-(--dashboard-accent-color) overscroll-none [-webkit-touch-callout:none]">
      <DashboardWindowChrome />
      <PermissionGate
        permissions={permissionCheck.permissions}
        ready={permissionCheck.ready}
        checking={permissionCheck.checking}
        refreshing={permissionCheck.refreshing}
        repairing={permissionCheck.repairing}
        onRefresh={() => {
          consent();
          permissionCheck.refresh();
        }}
        onRepair={(id) => {
          consent();
          permissionCheck.repair(id);
        }}
        onRepairAll={() => {
          consent();
          permissionCheck.repairAll();
        }}
        onSkip={(id) => {
          consent();
          permissionCheck.skip(id);
        }}
        telemetryEnabled={telemetryEnabled}
        onTelemetryChange={(value) => set(SETTINGS.TELEMETRY_ENABLED, value)}
      >
        <Sidebar
          section={section}
          saving={saving}
          onSectionChange={setSection}
        />
        <DashboardContent section={section} settings={settings} set={set} />
      </PermissionGate>
    </div>
  );
}
