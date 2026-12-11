---
name: log-to-eval-cases
description: Turn a downloaded Speakmap utterance log into a case file for the interpreter eval, then review every case with the user. Use when the user runs /log-to-eval-cases with a log file, or asks to turn a log into eval cases.
---

# Log to eval cases

Turn an utterance log (downloaded from the app, usually under `logs/`) into `interpreter-eval/cases/<log date>.json`, the case format described in `docs/tests/large.md`. The user reviews every case before it runs.

## 1. Draft the cases by command

Never retype a map, an id, a language or a transcript: a wrong `parentId` silently moves a case's starting point. Run the bundled script, which copies them from the log:

```bash
node .claude/skills/log-to-eval-cases/draft-cases.mjs <log file> interpreter-eval/cases/<log date>.json
```

`<log date>` is the date in the log's file name (`speakmap-log-2026-11-25T21-36-53.json` → `2026-11-25`). If that case file already exists, ask the user before overwriting it.

The script:
- makes one `draft` case per entry with a transcript, and leaves out the others (cancelled, empty), listing them;
- sets `inputGraph` to the entry's map before;
- drafts `expectedGraph` as the entry's map after, or its map before when the utterance did not apply;
- adds `previousGraph` (the map the app's undo would restore, replayed from the earlier entries) when the recorded answer started with an undo or the entry was flagged as an interpretation error;
- writes the outcome, the flags and the error note into `note`;
- reads entries without a `kind` as utterances, leaves out map-loaded and error entries, and drops the undo history at each map load: the history loaded from the file is not in the log, so cases after a load get no `previousGraph`;
- also drops the undo history when an utterance's map before differs from the previous utterance's map after: New map, restoring the stored map and picking up another tab's map are not logged.

## 2. Review each case with the user

Go through the cases in order, one at a time. For each, show the transcript, the note, `inputGraph` and the draft `expectedGraph` as indented trees with node ids, and ask whether the expected map is right.

- **Flagged as an interpretation error**: the draft is what went wrong. Propose the map the note asks for, edit `expectedGraph`, and show it.
- **Not flagged**: do not assume it was right. Check the transcript against the map yourself: a node under a parent other than the one named, a list collapsed into one node, or a node the user never said are mistakes even without a flag. Say so and propose a fix.
- **No clear right answer** (a truncated transcript where several outcomes are reasonable): propose dropping the case, and remove it only when the user agrees, saying why.
- **`previousGraph`**: keep it only when the right answer starts with an undo; remove it otherwise.
- **Corrections**: edit only `expectedGraph`, `previousGraph` (only to remove it) and `status`, with exact edits that leave the other cases untouched.

Set `status` to `reviewed` only when the user accepts the case. Once a case is reviewed, remove from its `note` the text that only applied to the draft ("still to be drafted").

## 3. Check the file

Run the eval on one reviewed case of the file with one run, which checks the whole file first:

```bash
npm run interpreter-eval -- interpreter-eval/cases/<log date>.json --case <id> --runs 1
```

A broken map or a repeated id stops the eval with the file, the case and the problem. Fix it and run again. This calls the real API once, so say so before running it.

End with a summary: how many cases are reviewed, which were dropped and why, and which are still drafts.
