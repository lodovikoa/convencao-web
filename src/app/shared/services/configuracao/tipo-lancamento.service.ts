import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { TipoLancamento } from '@shared/interfaces/configuracao/tipo-lancamento';
import { RespostaPaginada } from '@shared/interfaces/utilitarios/resposta-paginada';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TipoLancamentoService {

  private readonly API_URL = '/api/tiposlancamento';
  private readonly http = inject(HttpClient);

  listar(): Observable<TipoLancamento[]> {
    return this.http.get<TipoLancamento[]>(this.API_URL);
  }

  listarPaginado(page: number = 0, size:number = 10, tpLancamento?: string, vlTpLancamento?: number | null, dsConta?: string, sort: string = 'dsTipoLancamento,asc'): Observable<RespostaPaginada<TipoLancamento>> {
    let params = new HttpParams().set('page', page).set('size', size);

    if(sort && sort.trim() !== '') {
      params = params.set('sort', sort.trim());
    }

    if(tpLancamento && tpLancamento.trim() !== '') {
      params = params.set('dsTipoLancamento', tpLancamento.trim());
    }

    if(vlTpLancamento && vlTpLancamento > 0) {
      params = params.set('vlTipoLancamento', vlTpLancamento);
    }

    if(dsConta && dsConta.trim() != '') {
      params = params.set('dsConta', dsConta.trim());
    }

    return this.http.get<RespostaPaginada<TipoLancamento>>(`${this.API_URL}/listarPage`, { params });
  }

  buscarPorId(id: number):Observable<TipoLancamento> {
    return this.http.get<TipoLancamento>(`${this.API_URL}/${id}`);
  }

  cadastrar(entity: Partial<TipoLancamento>): Observable<TipoLancamento> {
    return this.http.post<TipoLancamento>(this.API_URL, entity);
  }

  editar(entity: any): Observable<TipoLancamento> {
    return this.http.put<TipoLancamento>(`${this.API_URL}/${entity.id}`, entity);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }
}
