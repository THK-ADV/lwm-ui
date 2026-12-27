import {HttpClient, provideHttpClient, withInterceptors} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import {INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG} from 'keycloak-angular'
import Keycloak from 'keycloak-js'
import {vi} from 'vitest'
import {environment} from '../environments/default'
import {interceptors} from './app.config'
import {backendCondition} from './security/keycloak.config'

it('sends requests to the backend together with the token', async () => {
    const keycloak = {authenticated: true, token: 'secret', updateToken: () => Promise.resolve(true)}
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(withInterceptors(interceptors)),
            provideHttpClientTesting(),
            {provide: Keycloak, useValue: keycloak},
            {provide: INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG, useValue: [backendCondition]}
        ]
    })
    TestBed.inject(HttpClient).get('courses').subscribe()
    const http = TestBed.inject(HttpTestingController)
    const {request} = await vi.waitFor(() => http.expectOne(`${environment.backend_url_prefix}/courses`))
    expect(request.headers.get('Authorization')).toBe('Bearer secret')
})

it('never matches another address for the token', () => {
    const {urlPattern} = backendCondition
    expect(urlPattern.test(`${environment.backend_url_prefix}x/courses`)).toBe(false)
    expect(urlPattern.test(`https://example.org${environment.backend_url_prefix}/courses`)).toBe(false)
    expect(urlPattern.test(`https://example.org/?${environment.backend_url_prefix}/`)).toBe(false)
})
