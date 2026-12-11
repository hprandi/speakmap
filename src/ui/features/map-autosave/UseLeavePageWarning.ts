import { useEffect } from "react";

export function useLeavePageWarning(shouldWarn: boolean): void {
  useEffect(() => {
    if (!shouldWarn) return;

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [shouldWarn]);
}
