import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Regiao } from '@shared/interfaces/configuracao/regiao';
import { RespostaPaginada } from '@shared/interfaces/utilitarios/resposta-paginada';
import { Observable } from 'rxjs';

@Service()
export class RegiaoService {

  private readonly API_URL = '/api/regiao';
  private readonly http = inject(HttpClient);

  listar(): Observable<Regiao[]> {
    return this.http.get<Regiao[]>(this.API_URL);
  }

  listarPaginado(page: number = 0, size: number = 10, dsRegiao?: string, sort?: string): Observable<RespostaPaginada<Regiao>> {
    let params = new HttpParams().set('page', page).set('size', size);

    if(sort && sort.trim() !== '') {
      params = params.set('sort', sort.trim());
    }

    if(dsRegiao && dsRegiao.trim() != '') {
      params = params.set('dsRegiao', dsRegiao.trim());
    }

    return this.http.get<RespostaPaginada<Regiao>>(`${this.API_URL}/listarPage`, { params });
  }

  buscarPorId(id: number): Observable<Regiao> {
    return this.http.get<Regiao>(`${this.API_URL}/${id}`);
  }

  cadastrar(entity: Partial<Regiao>): Observable<Regiao> {
    return this.http.post<Regiao>(this.API_URL, entity);
  }

  editar(entity: any): Observable<Regiao> {
    return this.http.put<Regiao>(`${this.API_URL}/${entity.id}`, entity);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }
}
