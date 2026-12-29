import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { RetornoErro } from '@shared/interfaces/utilitarios/retorno-erro';
import { ErrorModalService } from '@shared/services/global/error-modal.service';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const errorModalService = inject(ErrorModalService);

  return next(req).pipe(
    catchError((erro: HttpErrorResponse) => {
      let mensagemResumo = 'Ocorreu um erro inesperado na requisição.';
      const retornoErro = erro.error as RetornoErro | null;

      if(retornoErro) {
        if(retornoErro.dsMensUsuario || retornoErro.dsTitulo) {
           mensagemResumo = `OPERAÇÃO NÃO REALIZADA:\n` +
              (retornoErro.cdStatus ? `Código: ${retornoErro.cdStatus}\n `: '') +
              (retornoErro.dsTitulo ? `${retornoErro.dsTitulo}\n`: '') +
              (retornoErro.dsMensUsuario ? `${retornoErro.dsMensUsuario}` : '') ;
        } else if(erro.message) {
          mensagemResumo = erro.message;
        }
      } else if (erro.message) {
        mensagemResumo = erro.message;
      }

      console.error('[HTTP Error]', {
        Status: retornoErro?.cdStatus,
        Titulo: retornoErro?.dsTitulo,
      });

      // Dispara o modal globalmente de forma reativa
      errorModalService.mostrarErro(mensagemResumo);

      return throwError(() => erro);
    }),
  );
};
