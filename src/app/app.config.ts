import {ApplicationConfig, provideBrowserGlobalErrorListeners} from '@angular/core'
import {provideRouter} from '@angular/router'
import {provideHttpClient, withInterceptors} from '@angular/common/http'
import {MAT_FORM_FIELD_DEFAULT_OPTIONS, MatFormFieldDefaultOptions} from '@angular/material/form-field'
import {MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, MatButtonToggleDefaultOptions} from '@angular/material/button-toggle'
import {includeBearerTokenInterceptor} from 'keycloak-angular'
import {routes} from './app.routes'
import {provideLwmKeycloak} from './security/keycloak.config'
import {routeInterceptor} from './interceptors/route.interceptor'

const formFieldDefaults: MatFormFieldDefaultOptions = {appearance: 'outline'}

// The checkmark of a selected toggle would shift the layout.
const buttonToggleDefaults: MatButtonToggleDefaultOptions = {
    hideSingleSelectionIndicator: true
}

// The bearer token is matched against the rewritten URL.
export const interceptors = [routeInterceptor, includeBearerTokenInterceptor]

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes),
        provideLwmKeycloak(),
        provideHttpClient(withInterceptors(interceptors)),
        {provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: formFieldDefaults},
        {provide: MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, useValue: buttonToggleDefaults}
    ]
}
