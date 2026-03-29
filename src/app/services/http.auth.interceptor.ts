import { Injectable } from '@angular/core';
import {
    HttpInterceptor,
    HttpRequest,
    HttpResponse,
    HttpHandler,
    HttpEvent,
    HttpErrorResponse,
    HttpBackend,
    HttpClient
} from '@angular/common/http';
import 'rxjs/add/operator/take';
import 'rxjs/add/operator/switchMap';
import 'rxjs/add/operator/catch';

import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { UserService } from "./user/user.service";
import { SessionManagement } from '../utilities/session_management';
import { environment } from 'src/environments/environment-asset.uat';

@Injectable()
export class HttpAuthorizationInterceptor implements HttpInterceptor {
    isRefreshingToken: boolean = false;
    tokenSubject: BehaviorSubject<string> = new BehaviorSubject<string>(null);

    private readonly bypassHttp: HttpClient;
    private readonly session: SessionManagement;

    constructor(
        private readonly userService: UserService,
        backend: HttpBackend
    ) {
        // HttpClient built from HttpBackend bypasses all interceptors (avoids circular dependency)
        this.bypassHttp = new HttpClient(backend);
        this.session = new SessionManagement();
    }

    private reLoginAssetTracking(): Observable<string> {
        return this.bypassHttp.post<any>(`${environment.assetApiUrl}/auth/login`, {
            username: environment.username,
            password: environment.password
        }).pipe(
            switchMap(res => {
                if (res.success && res.data?.token) {
                    this.session.setAssetTrackingToken(res.data.token);
                    return [res.data.token as string];
                }
                return throwError(() => new Error('Asset tracking re-login failed: ' + (res.message ?? 'Unknown reason')));
            })
        );
    }

    intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        let isAssetRequest = false;
        let token = this.session.getAcToken();

        // If X-Use-Token is present, it's an asset tracking request
        if (req.headers.has('X-Use-Token')) {
            token = req.headers.get('X-Use-Token');
            isAssetRequest = true;
            const headers = req.headers.delete('X-Use-Token');
            req = req.clone({ headers });
        }

        const request = req.clone({
            setHeaders: { Authorization: 'Bearer ' + token }
        });

        return next.handle(request).pipe(
            map((event: HttpEvent<any>) => {
                if (event instanceof HttpResponse) { }
                return event;
            }),
            catchError((error: HttpErrorResponse) => {
                if (error instanceof HttpErrorResponse) {
                    switch (error.status) {
                        case 401:
                            if (isAssetRequest) {
                                // Re-login to asset tracking and retry original request
                                return this.reLoginAssetTracking().pipe(
                                    switchMap(newToken => {
                                        const retryReq = req.clone({
                                            setHeaders: { Authorization: 'Bearer ' + newToken }
                                        });
                                        return next.handle(retryReq);
                                    })
                                );
                            }
                            this.userService.logout();
                            return throwError("401");
                        case 403:
                            return throwError(error);
                        default:
                            return throwError(error);
                    }
                }
                return throwError(error);
            })
        );
    }
}
