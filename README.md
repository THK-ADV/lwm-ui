# LwmUi

Angular 22 frontend of the Praktikumstool (standalone components, `inject()`-based DI, signal inputs/outputs/queries,
signal-based component state with zoneless OnPush change detection, fetch-based `HttpClient`, `@angular/build` application builder).

## Environment

`src/environments/environment.ts` and `src/environments/environment.prod.ts` are not under version control
and have to be provided locally (backend URL and Keycloak configuration).

## Package manager

The project uses [pnpm](https://pnpm.io). The version is pinned via the `packageManager` field in `package.json`,
so running `corepack enable` once is enough to get the matching pnpm version. Install the dependencies with
`pnpm install` (or `pnpm install --frozen-lockfile` to install exactly what `pnpm-lock.yaml` specifies).
Dependencies that are allowed to run install scripts are listed under `allowBuilds` in `pnpm-workspace.yaml`.

## Development server

Run `pnpm dev` (`ng serve`) for a dev server. Navigate to `http://localhost:9002/`. The app will automatically reload if you change any of the source files.

## Code scaffolding

Run `pnpm ng generate component component-name` to generate a new standalone component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum`.

## Build

Run `pnpm prod` (`ng build --configuration production`) to build the project. The build artifacts will be stored in the `dist/lwm-ui` directory.

## Running unit tests

Run `pnpm test` (`ng test`) to execute the unit tests via [Vitest](https://vitest.dev) in a jsdom environment
(no browser required). Use `pnpm test --watch=false` for a single run.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://v22.angular.dev/cli).
