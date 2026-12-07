# Large tests

## Interpreter eval

The interpreter eval runs written cases through the real Claude interpreter and reports, for each case, how many runs ended in the expected map. Its result is a success rate per case, not a pass or fail. Use it to measure a change to the interpreter, such as its system prompt, before and after.

### Cases

Cases live in `interpreter-eval/cases/`, one JSON file per source (`2026-11-25.json` for the log of that day), and are committed. Each case holds:

- `id`: the id of the log entry it came from (`U7`), unique within its file.
- `status`: `draft` or `reviewed`. Only reviewed cases run.
- `language` and `transcript`: what the interpreter hears.
- `inputGraph`: the map the utterance starts from.
- `previousGraph` (optional): the map an undo goes back to, only for cases whose right answer is an undo.
- `expectedGraph`: the map the user expects after the utterance.
- `note` (optional): context for reviewers, such as the error note of the log.

A run passes when its map and `expectedGraph` are the same tree of texts. Node ids, the focus, letter case, accents and spaces at the ends of texts are ignored.

To turn a downloaded utterance log into cases, run the `/log-to-eval-cases` skill in Claude Code with the log file, and review each case it proposes.

### Running

The eval needs an Anthropic API key in `ANTHROPIC_API_KEY`, set in the shell or in `.env.local` at the repository root (not committed):

```bash
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env.local
```

Run every case file of `interpreter-eval/cases/`, three runs per case:

```bash
npm run interpreter-eval
```

Run only some files, some cases, or more runs:

```bash
npm run interpreter-eval -- interpreter-eval/cases/2026-11-25.json
npm run interpreter-eval -- --case U7 --case U4
npm run interpreter-eval -- --case 2026-11-25:U7 --runs 10
```

A plain id selects that id in every file; `<file>:<id>` selects it in one file.

### Results

The eval first prints what it will run (cases, runs, files, model, effort and prompt fingerprint), then a progress line such as `Currently running 2026-11-25:U14 run 2/3 [12/75]`. At the end it prints a short summary:

```text
Succeeded: 16
Failed:    2  (2026-11-25:U4, 2026-11-25:U7)
Skipped:   0
Time:      median 1.9 s, p90 3.2 s, max 4.1 s per interpretation
Details:   interpreter-eval/results/<time>.json
```

A case succeeds only when every run passes. `Time` is how long the interpreter took to answer, useful to compare models and efforts. The details file (not committed) holds each case's rate and each distinct failing outcome with its count: the resulting map, or the error or rejection message when the map did not change. It also records each run's interpretation time, the model, the effort and a fingerprint of the system prompt.

The eval stops, without rates, when the API cannot be reached, the key is invalid, a case file is broken or a selected case does not exist.
