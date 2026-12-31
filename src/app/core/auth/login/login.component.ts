import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { form, FormField, FormRoot, minLength, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { UserCredentials } from '@shared/interfaces/auth/user-credentials';
import { LoginFacadeService } from '@shared/services/auth/login-facade.service';

@Component({
  selector: 'app-login',
  imports: [FormField, FormRoot],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly router = inject(Router);
  private readonly loginFacadeService = inject(LoginFacadeService);

  private readonly credentialsModel = signal<UserCredentials>({
    username: '',
    password: '',
  });

  protected readonly hidePassword = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly loginForm = form(this.credentialsModel, (schema) => {
      required(schema.username, { message: 'Informe o usuário.' });
      minLength(schema.username, 1, {});

      required(schema.password, { message: 'Informe a senha.' });
      minLength(schema.password, 1, {});
    },
    {
      submission: {
        action: async (field) => {
          this.errorMessage.set(null);

          const payload: UserCredentials = {
            username: field.username().value().trim(),
            password: field.password().value(),
          };

          try {
            await firstValueFrom(this.loginFacadeService.login(payload));
            await this.router.navigate(['']);
            return undefined;
          } catch (err) {
            if (err instanceof HttpErrorResponse) {
              if (err.status === 401) {
                const message = 'Credenciais inválidas, tente novamente.';
                this.errorMessage.set(message);
                return [{ kind: 'invalidCredentials', message }];
              }

              if (err.status >= 500) {
                const message =
                  'Erro de comunicação, informe ao administrador responsável.';
                this.errorMessage.set(message);
                return [{ kind: 'serverError', message }];
              }
            }

            const message = 'Não foi possível concluir o login.';
            this.errorMessage.set(message);
            return [{ kind: 'unexpectedError', message }];
          }
        },
      },
    }
  );

  public togglePassword(): void {
    this.hidePassword.update((prev) => !prev);
  }
}
