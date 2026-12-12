import { describe, expect, it } from "vitest";
import {
  MicrophonePermission,
  type MediaDevicesLike,
  type PermissionStatusLike,
  type PermissionsLike,
} from "./MicrophonePermission";

class FakePermissionStatus implements PermissionStatusLike {
  private readonly listeners: (() => void)[] = [];
  state: PermissionState;

  constructor(state: PermissionState) {
    this.state = state;
  }

  addEventListener(_type: "change", listener: () => void): void {
    this.listeners.push(listener);
  }

  change(state: PermissionState): void {
    this.state = state;
    for (const listener of this.listeners) listener();
  }
}

function permissionsReporting(status: FakePermissionStatus): PermissionsLike {
  return { query: () => Promise.resolve(status) };
}

class FakeTrack {
  stopped = false;

  stop(): void {
    this.stopped = true;
  }
}

class FakeMediaDevices implements MediaDevicesLike {
  readonly tracks = [new FakeTrack(), new FakeTrack()];
  private readonly allows: boolean;
  opened = 0;

  constructor(allows: boolean) {
    this.allows = allows;
  }

  getUserMedia(): Promise<{ getTracks(): FakeTrack[] }> {
    this.opened++;
    if (!this.allows) return Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
    return Promise.resolve({ getTracks: () => this.tracks });
  }
}

describe("MicrophonePermission", () => {
  describe("Microphone permission is asked from a card", () => {
    it.each(["granted", "prompt", "denied"] as const)(
      "when the permission is read as %s, then the state is the same",
      async (browserState) => {
        // given
        const permissions = permissionsReporting(new FakePermissionStatus(browserState));

        // when
        const permission = await MicrophonePermission.read({ permissions });

        // then
        expect(permission.getState()).toBe(browserState);
      },
    );

    it("when the permission changes, then the state follows and listeners are notified", async () => {
      // given
      const status = new FakePermissionStatus("prompt");
      const permission = await MicrophonePermission.read({ permissions: permissionsReporting(status) });
      const notifiedStates: string[] = [];
      permission.subscribe(() => notifiedStates.push(permission.getState()));

      // when
      status.change("denied");

      // then
      expect(permission.getState()).toBe("denied");
      expect(notifiedStates).toEqual(["denied"]);
    });

    it("when a listener unsubscribes, then it is no longer notified", async () => {
      // given
      const status = new FakePermissionStatus("prompt");
      const permission = await MicrophonePermission.read({ permissions: permissionsReporting(status) });
      let notifications = 0;
      const unsubscribe = permission.subscribe(() => notifications++);
      status.change("denied");

      // when
      unsubscribe();
      status.change("granted");

      // then
      expect(notifications).toBe(1);
    });

    it("when the microphone is requested, then it is opened and every track is stopped", async () => {
      // given
      const mediaDevices = new FakeMediaDevices(true);
      const status = new FakePermissionStatus("prompt");
      const permission = await MicrophonePermission.read({ permissions: permissionsReporting(status), mediaDevices });

      // when
      await permission.request();

      // then
      expect(mediaDevices.opened).toBe(1);
      expect(mediaDevices.tracks.every((track) => track.stopped)).toBe(true);
    });

    it("when the request is blocked, then the state is unchanged", async () => {
      // given
      const mediaDevices = new FakeMediaDevices(false);
      const status = new FakePermissionStatus("prompt");
      const permission = await MicrophonePermission.read({ permissions: permissionsReporting(status), mediaDevices });

      // when
      await permission.request();

      // then
      expect(mediaDevices.opened).toBe(1);
      expect(permission.getState()).toBe("prompt");
    });

    it("when the browser has no Permissions API, then the state is unknown", async () => {
      // given
      const browser = {};

      // when
      const permission = await MicrophonePermission.read(browser);

      // then
      expect(permission.getState()).toBe("unknown");
    });

    it("when the permission query is rejected, then the state is unknown", async () => {
      // given
      const permissions: PermissionsLike = { query: () => Promise.reject(new TypeError("microphone")) };

      // when
      const permission = await MicrophonePermission.read({ permissions });

      // then
      expect(permission.getState()).toBe("unknown");
    });
  });
});
