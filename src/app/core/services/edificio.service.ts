import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Edificio, EdificioRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class EdificioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/edificios`;

  listar(q = ''): Observable<Edificio[]> {
    const params = q.trim() ? new HttpParams().set('q', q.trim()) : undefined;
    return this.http.get<Edificio[]>(this.baseUrl, { params });
  }

  obtener(id: number): Observable<Edificio> {
    return this.http.get<Edificio>(`${this.baseUrl}/${id}`);
  }

  crear(request: EdificioRequest): Observable<Edificio> {
    return this.http.post<Edificio>(this.baseUrl, request);
  }

  actualizar(id: number, request: EdificioRequest): Observable<Edificio> {
    return this.http.put<Edificio>(`${this.baseUrl}/${id}`, request);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  subirFoto(id: number, file: File): Observable<Edificio> {
    const data = new FormData();
    data.append('file', file, file.name);
    return this.http.post<Edificio>(`${this.baseUrl}/${id}/foto`, data);
  }

  eliminarFoto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/foto`);
  }

  fotoUrl(edificio: Pick<Edificio, 'idEdificio' | 'fotoVersion'>, download = false): string {
    if (download) {
      return `${this.baseUrl}/${edificio.idEdificio}/foto?download=true`;
    }
    const v = edificio.fotoVersion ? `?v=${edificio.fotoVersion}` : '';
    return `${this.baseUrl}/${edificio.idEdificio}/foto${v}`;
  }
}
