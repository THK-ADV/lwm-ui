# LWM UI

## Engineering principles

- Solve the actual problem with the simplest correct implementation. Keep the diff focused and remove complexity made obsolete by the change.
- Choose data structures and algorithms for the expected volume and access patterns. Consider time and space together. Avoid repeated scans, redundant copies, unbounded concurrency and unnecessary round trips.
- Introduce an abstraction or dependency only for a concrete benefit today. Prefer existing platform capabilities and local conventions.
- Make control flow, data ownership and invariants easy to follow. Use comments for constraints or decisions the code cannot express.
- Preserve behavior and public contracts unless the task changes them. Check both ends of a changed API, including roles, failures and date/time semantics.
- Protect local changes, credentials and data. Never weaken a check, silence a diagnostic or discard a meaningful test to make a change pass.

## Angular and LWM

- Use standalone components and `inject()`. Derive state with `computed()`. Use RxJS for async flows, cancel stale reads and clean up subscriptions. Preserve the order of writes that depend on each other.
- Prefer Angular and Material primitives. Keep keyboard navigation, focus, accessible names and loading/error states usable.
- Check student, employee and course-specific permissions. The backend enforces access. A 409 while resolving authorities triggers registration in `UserContext`.
- Treat local calendar days and clock times separately from instants. Reuse the time model and date adapter. Check daylight-saving transitions when changing scheduling.
- Keep environment files local. Browser bundles are public. Keep URL rewriting before bearer-token matching in `app.config.ts`.

## Verification

- Use the pinned pnpm version and `pnpm install --frozen-lockfile`. Run `pnpm check` before handoff. See [README](README.md) for local and deployment configuration.
- Iterate with `pnpm test --watch=false --include 'src/app/models/time.model.spec.ts'` or another relevant spec. Run `pnpm format` for changed files or `pnpm exec prettier --write <paths>` for selected files.
- Demonstrate every behavior change. Extend a focused Vitest test for realistic regressions, especially permissions, forms, dates and request counts. For visible changes, exercise the affected flow in a real browser and inspect the rendered result.
- Check request counts, repeated work and the initial bundle size when changing data loading or dependencies.

## Review and feedback

- Always review your own diff before finishing. Look for simpler code, unnecessary work or allocations, missed callers and regressions. Report what you verified, the observed results and any gaps.
- Start an independent review only on explicit request. Respect review-only requests.
- Preferred implementation models are Claude Opus 5.6 (xhigh) or GPT-6.3 Astra (high). Self-review uses the implementing model. For independent review use GPT-6.2 Sol or GPT-6.3 Astra (high). Record the actual agent, model and reasoning effort for each role in the PR or completion report.
- For each finding give evidence and a proposed fix. Score importance (impact), urgency (time sensitivity) and confidence (certainty) separately from 0 to 10.
- Only auto-fix in-scope findings with a concrete benefit and confidence of at least 9/10. Investigate serious lower-confidence findings and flag remaining uncertainty.
- When a mistake recurs, identify its cause and suggest the smallest effective improvement. Prefer a clearer API, test, type or tool where possible. Seek maintainer approval for changes to principles, review policy or quality gates.
