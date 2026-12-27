import {EnvironmentProviders} from '@angular/core'
import {
    createInterceptorCondition,
    INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG,
    IncludeBearerTokenCondition,
    provideKeycloak
} from 'keycloak-angular'
import {environment} from '../../environments/default'

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// The bearer token is only attached to requests against the backend. All requests are routed there by the
// routeInterceptor, which therefore has to run before the includeBearerTokenInterceptor.
export const backendCondition = createInterceptorCondition<IncludeBearerTokenCondition>({
    urlPattern: new RegExp(`^${escapeRegExp(environment.backend_url_prefix)}(/.*)?$`, 'i')
})

export const provideLwmKeycloak = (): EnvironmentProviders =>
    provideKeycloak({
        config: {
            url: environment.keycloak.authUrl,
            realm: environment.keycloak.realm,
            clientId: environment.production ? 'lwm-frontend-prod' : 'lwm-frontend-dev'
        },
        initOptions: {
            onLoad: 'login-required',
            pkceMethod: 'S256',
            checkLoginIframe: false
        },
        providers: [{provide: INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG, useValue: [backendCondition]}]
    })
