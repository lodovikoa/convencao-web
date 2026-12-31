import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, of, throwError } from 'rxjs';
import { UserCredentials } from '@shared/interfaces/auth/user-credentials';
import { AuthTokenResponse } from '@shared/interfaces/auth/auth-token-response';
import { SKIP_ERROR_MODAL } from '@shared/tokens/http-context.tokens';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/login';

  login(payload: UserCredentials): Observable<AuthTokenResponse> {
    return this.http
      .post<AuthTokenResponse>(this.apiUrl, payload, {
        context: new HttpContext().set(SKIP_ERROR_MODAL, true),
      })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          return throwError(() => error);
        })
      );
  }

  recuperaToken(token: string) {
    return of({ token: token });
  }

  logout() {
    return of(null);
  }
}
