import { computed, inject, Injectable, signal } from '@angular/core';
import { AuthTokenDetails } from '@shared/interfaces/auth/auth-token-details';
import { AuthTokenResponse } from '@shared/interfaces/auth/auth-token-response';
import { jwtDecode } from 'jwt-decode';
import { map, Observable, of, pipe, switchMap, tap } from 'rxjs';
import { UserCredentials } from '../../interfaces/auth/user-credentials';
import { AuthService } from './auth.service';
import { AuthTokenStorageService } from './auth-token-storage.service';
import { LoggedInUserStoreService } from './logged-in-user-store.service';

@Injectable({ providedIn: 'root' })
export class LoginFacadeService {
  private readonly authService = inject(AuthService);
  private readonly authTokenStorageService = inject(AuthTokenStorageService);
  private readonly loggedInUserStoreService = inject(LoggedInUserStoreService);

  private readonly authTokenDetails = signal<AuthTokenDetails | null>(null);

  public readonly tokenDetalhe = computed<AuthTokenDetails | null>(() =>
    this.authTokenDetails()
  );

  public readonly roles = computed<readonly string[]>(() =>
    this.tokenDetalhe()?.realm_access?.roles ?? []
  );

  public login(userCredentials: UserCredentials): Observable<{ username: string }> {
    return this.authService.login(userCredentials).pipe(
      tap((res) => this.getDecodedToken(res.access_token)),
      this.createUserSession()
    );
  }

  public recuperaToken(token: string): Observable<{ username: string }> {
    this.getDecodedToken(token);
    return this.authService.recuperaToken(token).pipe(
      map((res) => ({ access_token: res.token } as AuthTokenResponse)),
      this.createUserSession()
    );
  }

  public logout() {
    return this.authService.logout().pipe(
      tap(() => {
        this.authTokenDetails.set(null);
        this.authTokenStorageService.remove();
        this.loggedInUserStoreService.logout();
      })
    );
  }

  private createUserSession() {
    return pipe(
      tap((res: AuthTokenResponse) => {
        this.authTokenStorageService.set(res.access_token);
      }),
      switchMap(() =>
        of({ username: (this.tokenDetalhe()?.preferred_username as string) ?? '' })
      ),
      tap((user) => this.loggedInUserStoreService.setUser(user))
    );
  }

  private getDecodedToken(token: string) {
    this.authTokenDetails.set(jwtDecode<AuthTokenDetails>(token));
  }

  public hasPermission(permission: string): boolean {
    return this.roles().includes(permission);
  }
}
