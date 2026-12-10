import {APP_INITIALIZER, ApplicationConfig, importProvidersFrom, provideZoneChangeDetection} from '@angular/core'
import {provideRouter} from '@angular/router'
import {provideHttpClient, withInterceptors, withInterceptorsFromDi} from '@angular/common/http'
import {provideAnimationsAsync} from '@angular/platform-browser/animations/async'
import {provideNativeDateAdapter} from '@angular/material/core'
import {MAT_FORM_FIELD_DEFAULT_OPTIONS, MatFormFieldDefaultOptions} from '@angular/material/form-field'
import {MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, MatButtonToggleDefaultOptions} from '@angular/material/button-toggle'
import {KeycloakAngularModule, KeycloakService} from 'keycloak-angular'
import {routes} from './app.routes'
import {keycloakInitializer} from './security/keycloak.initializer'
import {routeInterceptor} from './interceptors/route.interceptor'

const formFieldDefaults: MatFormFieldDefaultOptions = {appearance: 'outline'}

// Material 17 renders a checkmark in selected button toggles by default, which would shift the toggle layout
const buttonToggleDefaults: MatButtonToggleDefaultOptions = {
    hideSingleSelectionIndicator: true,
    hideMultipleSelectionIndicator: true
}

export const appConfig: ApplicationConfig = {
    providers: [
        // Coalesce change detection of events that bubble through several handlers (default since Angular 18)
        provideZoneChangeDetection({eventCoalescing: true}),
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
        {provide: MAT_BUTTON_TOGGLE_DEFAULT_OPTIONS, useValue: buttonToggleDefaults},
        {
            provide: APP_INITIALIZER,
            useFactory: keycloakInitializer,
            multi: true,
            deps: [KeycloakService],
        },
    ]
}
