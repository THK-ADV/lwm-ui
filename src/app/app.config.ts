import {ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection} from '@angular/core'
import {provideRouter} from '@angular/router'
import {provideHttpClient, withInterceptors} from '@angular/common/http'
import {provideNativeDateAdapter} from '@angular/material/core'
import {MAT_FORM_FIELD_DEFAULT_OPTIONS, MatFormFieldDefaultOptions} from '@angular/material/form-field'
import {MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, MatButtonToggleDefaultOptions} from '@angular/material/button-toggle'
import {includeBearerTokenInterceptor} from 'keycloak-angular'
import {routes} from './app.routes'
import {provideLwmKeycloak} from './security/keycloak.config'
import {routeInterceptor} from './interceptors/route.interceptor'

const formFieldDefaults: MatFormFieldDefaultOptions = {appearance: 'outline'}

// Material 17 renders a checkmark in selected button toggles by default, which would shift the toggle layout
const buttonToggleDefaults: MatButtonToggleDefaultOptions = {
    hideSingleSelectionIndicator: true,
    hideMultipleSelectionIndicator: true
}

export const appConfig: ApplicationConfig = {
    providers: [
        // Reports uncaught errors and unhandled promise rejections to the ErrorHandler
        provideBrowserGlobalErrorListeners(),
        // Change detection is driven by signals, the async pipe and template events instead of zone.js
        provideZonelessChangeDetection(),
        provideRouter(routes),
        // Initializes Keycloak (login required) before the app starts
        provideLwmKeycloak(),
        provideHttpClient(
            withInterceptors([routeInterceptor, includeBearerTokenInterceptor])
        ),
        provideNativeDateAdapter(),
        {provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: formFieldDefaults},
        {provide: MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, useValue: buttonToggleDefaults},
    ]
}
