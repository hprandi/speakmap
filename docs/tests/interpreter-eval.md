# Interpreter eval

- **Warning:** This eval uses your API key and consumes real tokens, **incurring actual USD costs**. Run it as needed and be mindful of the associated costs.
- The interpreter eval runs test cases against a real LLM interpreter and measures how often it produces the expected map.
- Each case reports a success rate rather than a binary pass or fail, accounting for the non-deterministic nature of LLMs.
- Use it to measure the impact of interpreter changes, such as system prompt updates or model configurations, by comparing results before and after.

### Cases

- Cases are stored and committed in `interpreter-eval/cases/`, with one JSON file per source (e.g. `2026-11-25.json`).
- Each case contains:
  - `id`: a log entry ID (e.g. `U7`), unique within its file.
  - `status`: either `draft` or `reviewed`. Only reviewed cases are evaluated.
  - `language` and `transcript`: the utterance received by the interpreter.
  - `inputGraph`: the map before the utterance.
  - `previousGraph` (optional): the map to restore when the expected action is an undo.
  - `expectedGraph`: the expected map after the utterance.
  - `note` (optional): additional context for reviewers.
- A run passes when the resulting map matches the expected tree of texts, regardless of node IDs, focus, capitalization, accents or leading and trailing whitespace.
- To generate cases from an utterance log, run the `/log-to-eval-cases` skill in Claude Code with the downloaded log file and review the generated cases.

### Running

- Set `ANTHROPIC_API_KEY` in your `.env.local` file at the repository root:

  ```bash
  echo "ANTHROPIC_API_KEY=sk-ant-..." > .env.local
  ```

- Run the eval:

  ```bash
  npm run interpreter-eval
  ```

- By default, all reviewed cases across all files are evaluated three times.
- Available arguments:
  - `<file>`: run cases from a specific file (e.g. `interpreter-eval/cases/2026-11-25.json`).
  - `--case <id>`: select a case by ID across all files (e.g. `--case U7`). Can be repeated to select multiple cases.
  - `--case <file>:<id>`: select a case from a specific file (e.g. `--case 2026-11-25:U7`).
  - `--runs <number>`: override the number of runs per case (default: `3`).
- Example:

  ```bash
  npm run interpreter-eval -- --case 2026-11-25:U7 --runs 10
  ```

### Results

- Once completed, the eval prints a summary.
- Detailed results are saved in `interpreter-eval/results/` and are not committed. They include:
  - Success rate per case.
  - Distinct failing outcomes and their frequency, including unexpected maps, errors and rejection messages.
  - Interpretation time per run.
  - Model, effort and system prompt fingerprint.