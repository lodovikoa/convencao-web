import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { PlanoContas } from '@shared/interfaces/configuracao/plano-contas';
import { RespostaPaginada } from '@shared/interfaces/utilitarios/resposta-paginada';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PlanoContasService {
  private readonly API_URL = '/api/planocontas';
  private readonly http = inject(HttpClient);

  // Listar tudo
  listar(): Observable<PlanoContas[]> {
    return this.http.get<PlanoContas[]>(this.API_URL);
  }

  // Listar por Convencao
  listarPorConvencao(convencaoId: number): Observable<PlanoContas[]> {
    return this.http.get<PlanoContas[]>(`${this.API_URL}/convencaoId/${convencaoId}`);
  }

  // Listar paginado
  listarPaginado(page: number = 0, size: number = 10, cdConta?: number | null, dsConta?: string, tpConta?: string, sort: string = 'cdConta,asc'): Observable<RespostaPaginada<PlanoContas>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    if (sort && sort.trim() !== '') {
      params = params.set('sort', sort.trim());
    }

    if (cdConta && cdConta > 0) {
      params = params.set('cdConta', cdConta);
    }

    if (dsConta && dsConta.trim() !== '') {
      params = params.set('dsConta', dsConta.trim());
    }

    if (tpConta && tpConta.trim() !== '') {
      params = params.set('tpConta', tpConta.trim());
    }

    return this.http.get<RespostaPaginada<PlanoContas>>(`${this.API_URL}/listarPage`, { params });
  }


  // Buscar por id
  buscarPorId(id: number): Observable<PlanoContas> {
    return this.http.get<PlanoContas>(`${this.API_URL}/${id}`);
  }

  // Cadastrar nova conta
  cadastrar(entity: Partial<PlanoContas>): Observable<PlanoContas> {
    return this.http.post<PlanoContas>(this.API_URL, entity);
  }

  // Alterar uma conta
  editar(entity: any): Observable<PlanoContas> {
    return this.http.put<PlanoContas>(`${this.API_URL}/${entity.id}`, entity);
  }

  // Excluir uma conta
  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }
}
