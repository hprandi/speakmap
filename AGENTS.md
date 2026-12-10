# Agent instructions

Follow the contribution guide and every convention below when working in this repository.

@CONTRIBUTING.md

@docs/conventions/naming.md

@docs/conventions/tests.md

@docs/conventions/ui.md

@docs/tests/philosophy.md

@docs/tests/small.md

## Documentations are guardrails
When a task violates a guideline or convention from (`docs/`, `CONTRIBUTING.md`, this file), stop and ask the user for explicit authorization before doing it, saying which convention and why.
This includes writing anything new in the project docs: adding, changing or removing a rule needs the user's explicit authorization, even when a plan, a task list or a spec already includes it.

## Commands that cost money
Before running any test or command that calls a real paid API and spends real tokens, ask the user explicitly whether to run it, and wait for their answer. Ask every time, even when a plan, a task list or an earlier answer already includes the run.
The main example is the interpreter eval (`npm run interpreter-eval`), which calls the Anthropic API on every run of every case. 
