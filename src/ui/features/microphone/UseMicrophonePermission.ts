import { useSyncExternalStore } from "react";
import type { MicrophonePermission, MicrophonePermissionState } from "./MicrophonePermission";

export function useMicrophonePermission(permission: MicrophonePermission): MicrophonePermissionState {
  return useSyncExternalStore(
    (onChange) => permission.subscribe(onChange),
    () => permission.getState(),
  );
}
