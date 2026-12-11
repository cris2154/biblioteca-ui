import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Departamento,
  DepartamentoFiltros,
  DepartamentoRequest,
  EstadoOption,
  ResumenInmuebles,
} from '../models';

@Injectable({ providedIn: 'root' })
export class DepartamentoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/departamentos`;

  listar(filtros: DepartamentoFiltros = {}): Observable<Departamento[]> {
    let params = new HttpParams();
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    if (filtros.idEdificio) params = params.set('idEdificio', filtros.idEdificio);
    if (filtros.estado) params = params.set('estado', filtros.estado);
    if (filtros.minHabitaciones) params = params.set('minHabitaciones', filtros.minHabitaciones);
    if (filtros.minBanos) params = params.set('minBanos', filtros.minBanos);
    if (filtros.precioMax) params = params.set('precioMax', filtros.precioMax);
    return this.http.get<Departamento[]>(this.baseUrl, { params });
  }

  obtener(id: number): Observable<Departamento> {
    return this.http.get<Departamento>(`${this.baseUrl}/${id}`);
  }

  resumen(): Observable<ResumenInmuebles> {
    return this.http.get<ResumenInmuebles>(`${this.baseUrl}/resumen`);
  }

  estados(): Observable<EstadoOption[]> {
    return this.http.get<EstadoOption[]>(`${this.baseUrl}/estados`);
  }

  crear(request: DepartamentoRequest): Observable<Departamento> {
    return this.http.post<Departamento>(this.baseUrl, request);
  }

  actualizar(id: number, request: DepartamentoRequest): Observable<Departamento> {
    return this.http.put<Departamento>(`${this.baseUrl}/${id}`, request);
  }

  alquilar(id: number): Observable<Departamento> {
    return this.http.patch<Departamento>(`${this.baseUrl}/${id}/alquilar`, null);
  }

  liberar(id: number): Observable<Departamento> {
    return this.http.patch<Departamento>(`${this.baseUrl}/${id}/liberar`, null);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  subirFoto(id: number, file: File): Observable<Departamento> {
    const data = new FormData();
    data.append('file', file, file.name);
    return this.http.post<Departamento>(`${this.baseUrl}/${id}/foto`, data);
  }

  eliminarFoto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/foto`);
  }

  subirDocumento(id: number, file: File): Observable<Departamento> {
    const data = new FormData();
    data.append('file', file, file.name);
    return this.http.post<Departamento>(`${this.baseUrl}/${id}/documento`, data);
  }

  eliminarDocumento(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/documento`);
  }

  obtenerDocumentoBlob(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/documento`, { responseType: 'blob' });
  }

  fotoUrl(depto: Pick<Departamento, 'idDepartamento' | 'fotoVersion'>, download = false): string {
    if (download) {
      return `${this.baseUrl}/${depto.idDepartamento}/foto?download=true`;
    }
    const v = depto.fotoVersion ? `?v=${depto.fotoVersion}` : '';
    return `${this.baseUrl}/${depto.idDepartamento}/foto${v}`;
  }

  documentoUrl(idDepartamento: number, download = false): string {
    return `${this.baseUrl}/${idDepartamento}/documento${download ? '?download=true' : ''}`;
  }
}
