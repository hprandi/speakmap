import { downloadJsonFile } from "./DownloadJsonFile";

export type SaveOutcome = "saved" | "cancelled";

type SaveFilePickerOptions = {
  readonly suggestedName: string;
  readonly types: readonly { readonly description: string; readonly accept: Record<string, readonly string[]> }[];
};

type WritableFile = {
  write(data: string): Promise<void>;
  close(): Promise<void>;
};

type SaveFileHandle = {
  createWritable(): Promise<WritableFile>;
};

type WindowWithSaveFilePicker = Window & {
  showSaveFilePicker?: (options: SaveFilePickerOptions) => Promise<SaveFileHandle>;
};

export async function saveJsonFile(defaultName: string, json: string): Promise<SaveOutcome> {
  const browserWindow: WindowWithSaveFilePicker = window;
  if (browserWindow.showSaveFilePicker === undefined) {
    downloadJsonFile(defaultName, json);
    return "saved";
  }

  let handle: SaveFileHandle;
  try {
    handle = await browserWindow.showSaveFilePicker({
      suggestedName: defaultName,
      types: [{ description: "JSON file", accept: { "application/json": [".json"] } }],
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    throw error;
  }

  const file = await handle.createWritable();
  await file.write(json);
  await file.close();
  return "saved";
}
