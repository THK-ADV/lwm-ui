import {HttpInterceptorFn} from '@angular/common/http'
import {environment} from '../../environments/environment'

export const routeInterceptor: HttpInterceptorFn = (req, next) =>
    next(req.clone({url: `${environment.backend_url_prefix}/${req.url}`}))
