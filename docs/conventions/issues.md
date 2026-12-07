# Issues and changes

- We use GitHub Issues to track work and OpenSpec to plan it. Issues live in this repository, while planning artifacts live in `speakmap-spec`.
- An issue can contain one or more OpenSpec changes. Each change belongs to a single issue.
- When creating a change, reference its issue at the top of `proposal.md` (e.g. `**Issue**: hprandi/speakmap#2`). This allows GitHub to link them across repositories.
- Keep track of changes in the issue description using a checklist (e.g. `- [ ] add-interpreter-eval`). Use change names rather than paths, since changes are moved when archived.
- Commit planning artifacts directly to `main` in `speakmap-spec`, referencing the issue in the commit message (e.g. `Plan interpreter eval (hprandi/speakmap#2)`).
- Create one branch per issue, named after its number and purpose (e.g. `2-create-interpreter-eval`).
- Once all changes are complete, open a pull request with `Closes #2` (or the corresponding issue number) so GitHub automatically closes the issue when the PR is merged.