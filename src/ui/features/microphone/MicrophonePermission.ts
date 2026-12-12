export type MicrophonePermissionState = PermissionState | "unknown";

export type PermissionStatusLike = {
  readonly state: PermissionState;
  addEventListener(type: "change", listener: () => void): void;
};

export type PermissionsLike = {
  query(descriptor: { readonly name: "microphone" }): Promise<PermissionStatusLike>;
};

export type MediaDevicesLike = {
  getUserMedia(constraints: { readonly audio: true }): Promise<{ getTracks(): readonly { stop(): void }[] }>;
};

export type MicrophonePermissionBrowser = {
  readonly permissions?: PermissionsLike;
  readonly mediaDevices?: MediaDevicesLike;
};

export class MicrophonePermission {
  private readonly status: PermissionStatusLike | null;
  private readonly mediaDevices: MediaDevicesLike | undefined;
  private readonly listeners = new Set<() => void>();

  private constructor(status: PermissionStatusLike | null, mediaDevices: MediaDevicesLike | undefined) {
    this.status = status;
    this.mediaDevices = mediaDevices;
    status?.addEventListener("change", () => this.notify());
  }

  static async read({ permissions, mediaDevices }: MicrophonePermissionBrowser): Promise<MicrophonePermission> {
    const status = await queryMicrophone(permissions);
    return new MicrophonePermission(status, mediaDevices);
  }

  getState(): MicrophonePermissionState {
    return this.status?.state ?? "unknown";
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The outcome arrives as a permission change, so a blocked or dismissed prompt is not an error here. */
  async request(): Promise<void> {
    try {
      const stream = await this.mediaDevices?.getUserMedia({ audio: true });
      for (const track of stream?.getTracks() ?? []) track.stop();
    } catch {
      return;
    }
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}

async function queryMicrophone(permissions: PermissionsLike | undefined): Promise<PermissionStatusLike | null> {
  if (permissions === undefined) return null;
  try {
    return await permissions.query({ name: "microphone" });
  } catch {
    return null;
  }
}
