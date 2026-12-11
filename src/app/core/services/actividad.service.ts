import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RegistroLog } from '../models';

@Injectable({ providedIn: 'root' })
export class ActividadService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/logs`;

  listar(modulo = '', q = ''): Observable<RegistroLog[]> {
    let params = new HttpParams();
    if (modulo.trim()) params = params.set('modulo', modulo.trim());
    if (q.trim()) params = params.set('q', q.trim());
    return this.http.get<RegistroLog[]>(this.baseUrl, { params });
  }

  exportarUrl(modulo = '', q = '', download = true): string {
    const query = new URLSearchParams();
    if (modulo.trim()) query.set('modulo', modulo.trim());
    if (q.trim()) query.set('q', q.trim());
    query.set('download', String(download));
    return `${this.baseUrl}/exportar?${query.toString()}`;
  }
}
