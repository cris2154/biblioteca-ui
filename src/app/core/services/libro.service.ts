import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GeneroOption, Libro, LibroFiltros, LibroRequest, ResumenBiblioteca } from '../models';

@Injectable({ providedIn: 'root' })
export class LibroService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/libros`;

  listar(filtros: LibroFiltros = {}): Observable<Libro[]> {
    let params = new HttpParams();
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    if (filtros.genero) params = params.set('genero', filtros.genero);
    if (filtros.autorId) params = params.set('autorId', filtros.autorId);
    if (filtros.soloDisponibles) params = params.set('soloDisponibles', true);
    return this.http.get<Libro[]>(this.baseUrl, { params });
  }

  obtener(id: number): Observable<Libro> {
    return this.http.get<Libro>(`${this.baseUrl}/${id}`);
  }

  resumen(): Observable<ResumenBiblioteca> {
    return this.http.get<ResumenBiblioteca>(`${this.baseUrl}/resumen`);
  }

  generos(): Observable<GeneroOption[]> {
    return this.http.get<GeneroOption[]>(`${this.baseUrl}/generos`);
  }

  crear(request: LibroRequest): Observable<Libro> {
    return this.http.post<Libro>(this.baseUrl, request);
  }

  actualizar(id: number, request: LibroRequest): Observable<Libro> {
    return this.http.put<Libro>(`${this.baseUrl}/${id}`, request);
  }

  prestar(id: number): Observable<Libro> {
    return this.http.patch<Libro>(`${this.baseUrl}/${id}/prestar`, null);
  }

  devolver(id: number): Observable<Libro> {
    return this.http.patch<Libro>(`${this.baseUrl}/${id}/devolver`, null);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
