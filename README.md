# LwmUi

Angular frontend of the Praktikumstool.

## Verify a change

Use Node.js 26 and the pnpm version pinned in `package.json`. From a fresh Git checkout run

```sh
pnpm install --frozen-lockfile
pnpm check
```

The same command runs in the GitHub Actions `Check` job. It checks formatting, lints the application and templates,
runs Vitest once, then builds with production optimizations, type checks and size budgets. The initial bundle
warns at 1.35 MB and fails at 1.5 MB. Tests and this build use the inert values in `src/environments/default.ts`.
The check build goes to `dist/check` and is unsuitable for deployment.

- `pnpm test` runs Vitest in watch mode, without a browser.
- `pnpm lint` checks all application TypeScript and templates, including inline templates.
- `pnpm format` formats changed TS, HTML, SCSS and tooling files with Prettier. `pnpm format:check` only checks.
  The scope includes changes since the merge base with `origin/master` plus local and untracked files.
  Without that remote ref, the local comparison starts at `HEAD`. Set `FORMAT_BASE` to an explicit Git revision to override it.
- Dependencies allowed to run install scripts are listed under `allowBuilds` in `pnpm-workspace.yaml`.
- See [AGENTS.md](AGENTS.md) for change, verification and review expectations.

## Local environment

For `pnpm dev`, copy `src/environments/default.ts` to `src/environments/environment.ts`, set `production: false`
and supply the backend URL (e.g. `http://localhost:9000`) and the public Keycloak settings: the same `authUrl` as the
backend and `LWM` as `realm`, which brokers the CampusID login. Development uses the Keycloak client `lwm-frontend-dev`
with PKCE S256. The dev server runs on http://localhost:9002. `pnpm prod` reads `src/environments/environment.prod.ts`
instead and writes to `dist/lwm-ui`. Git ignores both files.
Angular bundles their values into JavaScript visible to every browser, so omit `clientSecret`.

## Login and permissions

Login reads the user and `authorities` from `POST /users`. Later permission refreshes use `GET /authorities` and
retry registration once on a 409. Changing CampusID clears the previous session's permissions. Course assistants can
open their assigned courses and appointments. Both calendars use the same guarded route under `/e/courses`.
Old student appointment links redirect there. If a saved partner is missing from a successfully loaded
list, the student must clear or replace that choice before saving.
