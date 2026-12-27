import {ApplicationConfig, provideBrowserGlobalErrorListeners} from '@angular/core'
import {provideRouter} from '@angular/router'
import {provideHttpClient, withInterceptors} from '@angular/common/http'
import {MAT_FORM_FIELD_DEFAULT_OPTIONS, MatFormFieldDefaultOptions} from '@angular/material/form-field'
import {includeBearerTokenInterceptor} from 'keycloak-angular'
import {routes} from './app.routes'
import {provideLwmKeycloak} from './security/keycloak.config'
import {routeInterceptor} from './interceptors/route.interceptor'

const formFieldDefaults: MatFormFieldDefaultOptions = {appearance: 'outline'}

// The bearer token is matched against the rewritten URL.
export const interceptors = [routeInterceptor, includeBearerTokenInterceptor]

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes),
        provideLwmKeycloak(),
        provideHttpClient(withInterceptors(interceptors)),
        {provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: formFieldDefaults}
    ]
}
