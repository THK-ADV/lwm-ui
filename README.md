# LwmUi

Angular 20 frontend of the Praktikumstool (standalone components, `inject()`-based DI, signal inputs/outputs/queries,
signal-based component state with zoneless change detection, `@angular/build` application builder).

## Environment

`src/environments/environment.ts` and `src/environments/environment.prod.ts` are not under version control
and have to be provided locally (backend URL and Keycloak configuration).

## Development server

Run `npm run dev` (`ng serve`) for a dev server. Navigate to `http://localhost:9002/`. The app will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new standalone component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum`.

## Build

Run `npm run prod` (`ng build --configuration production`) to build the project. The build artifacts will be stored in the `dist/lwm-ui` directory.

## Running unit tests

Run `npm test` (`ng test`) to execute the unit tests via [Karma](https://karma-runner.github.io). Set `CHROME_BIN` if Chrome is not on your path.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://v20.angular.dev/cli).
