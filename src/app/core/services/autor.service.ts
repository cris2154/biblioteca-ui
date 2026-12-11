import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Autor, AutorRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class AutorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/autores`;

  listar(q = ''): Observable<Autor[]> {
    const params = q.trim() ? new HttpParams().set('q', q.trim()) : undefined;
    return this.http.get<Autor[]>(this.baseUrl, { params });
  }

  obtener(id: number): Observable<Autor> {
    return this.http.get<Autor>(`${this.baseUrl}/${id}`);
  }

  crear(request: AutorRequest): Observable<Autor> {
    return this.http.post<Autor>(this.baseUrl, request);
  }

  actualizar(id: number, request: AutorRequest): Observable<Autor> {
    return this.http.put<Autor>(`${this.baseUrl}/${id}`, request);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
