import { expect, vi } from "vitest";
import type { Operation } from "../../domain/Operation";
import { GraphStore } from "../../editor/GraphStore";
import { InMemoryMapStorage } from "../../editor/storage/memory/InMemoryMapStorage";
import { FakeInterpreter } from "../fakes/FakeInterpreter";
import { FakeTranscriber } from "../fakes/FakeTranscriber";
import { Orchestrator } from "../Orchestrator";
import type { CycleStatus } from "../OrchestratorState";
import { UtteranceLog } from "../utterance-log/UtteranceLog";

export type OrchestratorTestContext = ReturnType<typeof setupOrchestrator>;

export function setupOrchestrator() {
  const transcriber = new FakeTranscriber();
  const interpreter = new FakeInterpreter();
  const graphStore = new GraphStore(new InMemoryMapStorage());
  const utteranceLog = new UtteranceLog();
  const orchestrator = new Orchestrator({
    transcriber,
    interpreter,
    graphStore,
    utteranceLog,
    releaseTailMs: 0,
  });
  const statuses: CycleStatus[] = [];
  orchestrator.subscribe((state) => statuses.push(state.status));
  return { transcriber, interpreter, graphStore, utteranceLog, orchestrator, statuses };
}

/** Runs a cycle up to the interpreter call. The cycle is wrapped because awaiting a returned promise would wait for it. */
export async function speakUntilInterpreting(context: OrchestratorTestContext, transcript: string) {
  context.orchestrator.startCapture("en-US");
  const cycle = context.orchestrator.stopCapture();
  context.transcriber.transcript.resolve(transcript);
  await vi.waitFor(() => expect(context.interpreter.calls).toHaveLength(1));
  return { cycle };
}

export async function speak(context: OrchestratorTestContext, transcript: string, operations: Operation[]) {
  context.transcriber.transcript.resolve(transcript);
  context.interpreter.result.resolve({ operations });
  context.orchestrator.startCapture("en-US");
  await context.orchestrator.stopCapture();
}
