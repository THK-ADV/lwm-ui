import {APP_INITIALIZER, ApplicationConfig, importProvidersFrom} from '@angular/core'
import {provideRouter} from '@angular/router'
import {provideHttpClient, withInterceptors, withInterceptorsFromDi} from '@angular/common/http'
import {provideAnimationsAsync} from '@angular/platform-browser/animations/async'
import {provideNativeDateAdapter} from '@angular/material/core'
import {MAT_FORM_FIELD_DEFAULT_OPTIONS, MatFormFieldDefaultOptions} from '@angular/material/form-field'
import {KeycloakAngularModule, KeycloakService} from 'keycloak-angular'
import {routes} from './app.routes'
import {keycloakInitializer} from './security/keycloak.initializer'
import {routeInterceptor} from './interceptors/route.interceptor'

const formFieldDefaults: MatFormFieldDefaultOptions = {appearance: 'outline'}

export const appConfig: ApplicationConfig = {
    providers: [
        provideRouter(routes),
        // KeycloakAngularModule registers the class-based KeycloakBearerInterceptor via HTTP_INTERCEPTORS
        importProvidersFrom(KeycloakAngularModule),
        provideHttpClient(
            withInterceptorsFromDi(),
            withInterceptors([routeInterceptor])
        ),
        provideAnimationsAsync(),
        provideNativeDateAdapter(),
        {provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: formFieldDefaults},
        {
            provide: APP_INITIALIZER,
            useFactory: keycloakInitializer,
            multi: true,
            deps: [KeycloakService],
        },
    ]
}
