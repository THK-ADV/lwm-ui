import {ApplicationConfig, provideBrowserGlobalErrorListeners} from '@angular/core'
import {provideRouter} from '@angular/router'
import {provideHttpClient, withInterceptors} from '@angular/common/http'
import {provideNativeDateAdapter} from '@angular/material/core'
import {MAT_FORM_FIELD_DEFAULT_OPTIONS, MatFormFieldDefaultOptions} from '@angular/material/form-field'
import {MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, MatButtonToggleDefaultOptions} from '@angular/material/button-toggle'
import {MAT_ICON_DEFAULT_OPTIONS, MatIconDefaultOptions} from '@angular/material/icon'
import {includeBearerTokenInterceptor} from 'keycloak-angular'
import {routes} from './app.routes'
import {provideLwmKeycloak} from './security/keycloak.config'
import {routeInterceptor} from './interceptors/route.interceptor'

const formFieldDefaults: MatFormFieldDefaultOptions = {appearance: 'outline'}

const iconDefaults: MatIconDefaultOptions = {fontSet: 'material-icons-outlined'}

// Material 17 renders a checkmark in selected button toggles by default, which would shift the toggle layout
const buttonToggleDefaults: MatButtonToggleDefaultOptions = {
    hideSingleSelectionIndicator: true,
    hideMultipleSelectionIndicator: true
}

// Change detection is zoneless (default since Angular 21): it is driven by signals, the async pipe and template events
export const appConfig: ApplicationConfig = {
    providers: [
        // Reports uncaught errors and unhandled promise rejections to the ErrorHandler
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes),
        // Initializes Keycloak (login required) before the app starts
        provideLwmKeycloak(),
        // uses the fetch backend (default since Angular 22); the app doesn't need XHR-only upload progress events
        provideHttpClient(withInterceptors([routeInterceptor, includeBearerTokenInterceptor])),
        provideNativeDateAdapter(),
        {provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: formFieldDefaults},
        {provide: MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, useValue: buttonToggleDefaults},
        {provide: MAT_ICON_DEFAULT_OPTIONS, useValue: iconDefaults}
    ]
}
