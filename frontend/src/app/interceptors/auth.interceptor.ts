import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, from, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

import { AuthService } from '../services/auth.service';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Convert Promise to Observable
    return from(this.authService.getSessionToken()).pipe(
      switchMap(token => {
        let authReq = request;

        authReq = authReq.clone({
          setHeaders: {
            'X-Supabase-Project': 'mynipto'
          }
        });

        // Add authorization header if token exists
        if (token) {
          authReq = authReq.clone({
            setHeaders: {
              Authorization: `Bearer ${token}`
            }
          });
        }

        // Add Content-Type header for POST, PUT, PATCH requests if not present
        if (['POST', 'PUT', 'PATCH'].includes(request.method) && !authReq.headers.has('Content-Type')) {
           // Angular default is application/json for objects, but good to be explicit if needed
           // However, if we upload files, we shouldn't force it.
           // Let's stick to the guide's recommendation:
           // "Content-Type: application/json"
           authReq = authReq.clone({
             setHeaders: {
               'Content-Type': 'application/json'
             }
           });
        }

        return next.handle(authReq).pipe(
          catchError((error: HttpErrorResponse) => {
            if (error.status === 401) {
              // Token might be invalid or expired. Supabase client handles refresh,
              // but if the API rejects it, we should probably logout.
              // Or maybe we need to refresh? getSessionToken() gets the current valid token (refreshing if needed).
              // So if we still get 401, it's a real auth error.
              this.authService.logout().subscribe();
            }
            return throwError(() => error);
          })
        );
      })
    );
  }
}
