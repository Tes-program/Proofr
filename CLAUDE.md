# CLAUDE.md

Read `AGENTS.md` first — it's the canonical rules file and applies to you
exactly as it would to any other agent.

Operating notes specific to working in this repo with Claude Code:

- This is a 3-person hackathon team on a hard deadline (July 21). Bias
  toward finishing a complete, tested vertical slice over starting many
  half-built features.
- Use `pnpm --filter <app> <script>` to scope commands to one app
  (`pnpm --filter api test`, `pnpm --filter web dev`) rather than running
  everything from root every time.
- Before starting work in `apps/api`, `apps/web`, or `apps/mobile`, also
  read that app's local `CLAUDE.md` for stack-specific conventions.
- Don't install a new dependency without checking it isn't already
  available in the workspace root or another app — keep the dependency
  tree lean for a 4-day build.
- If you're about to make an architectural decision not covered by
  `AGENTS.md` or the app-level `CLAUDE.md` (e.g. how to structure auth),
  state the decision and reasoning in your output rather than silently
  picking one — the team needs to be able to follow what you did.
