import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { Libro } from '../../core/models';
import { LibroService } from '../../core/services/libro.service';
import { NotificacionService, extraerMensajeError } from '../../core/services/notificacion.service';
import { formatearBytes } from '../../core/utils/image-optimizer';

@Component({
  selector: 'app-libro-detalle',
  imports: [RouterLink],
  templateUrl: './libro-detalle.html',
})
export class LibroDetalle implements OnInit {
  readonly id = input.required<string>();

  private readonly libroService = inject(LibroService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly libro = signal<Libro | null>(null);
  protected readonly cargando = signal(true);
  protected readonly procesando = signal(false);

  protected readonly cargandoLectura = signal(false);
  protected readonly errorLectura = signal<string | null>(null);
  protected readonly textoLectura = signal<string | null>(null);
  protected readonly imagenLecturaUrl = signal<string | null>(null);
  protected readonly pdfLecturaUrl = signal<SafeResourceUrl | null>(null);
  protected readonly blobRawUrl = signal<string | null>(null);
  protected readonly tamanoFuente = signal(16);

  private objectUrlActual: string | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.liberarObjectUrl());
  }

  ngOnInit(): void {
    this.cargarLibro(Number(this.id()));
  }

  protected portadaSrc(libro: Libro, download = false): string {
    return this.libroService.portadaUrl(libro, download);
  }

  protected archivoDownloadUrl(libro: Libro): string {
    return this.libroService.archivoUrl(libro.id, true);
  }

  protected tamano(bytes: number | null): string {
    return formatearBytes(bytes);
  }

  protected ajustarFuente(delta: number): void {
    this.tamanoFuente.update((s) => Math.min(24, Math.max(13, s + delta)));
  }

  protected prestar(): void {
    const actual = this.libro();
    if (!actual) return;
    this.procesando.set(true);
    this.libroService.prestar(actual.id).subscribe({
      next: (l) => {
        this.libro.set(l);
        this.notificaciones.exito(`Préstamo registrado. Quedan ${l.stock} ejemplar(es).`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesando.set(false),
    });
  }

  protected devolver(): void {
    const actual = this.libro();
    if (!actual) return;
    this.procesando.set(true);
    this.libroService.devolver(actual.id).subscribe({
      next: (l) => {
        this.libro.set(l);
        this.notificaciones.exito(`Devolución registrada. Stock actual: ${l.stock}.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesando.set(false),
    });
  }

  private cargarLibro(id: number): void {
    this.cargando.set(true);
    this.libroService.obtener(id).subscribe({
      next: (libro) => {
        this.libro.set(libro);
        this.cargando.set(false);
        if (libro.tieneArchivo) {
          this.cargarContenidoLectura(libro);
        }
      },
      error: (err) => {
        this.notificaciones.errorHttp(err);
        this.router.navigate(['/']);
      },
    });
  }

  private cargarContenidoLectura(libro: Libro): void {
    this.cargandoLectura.set(true);
    this.errorLectura.set(null);
    this.libroService.obtenerArchivoBlob(libro.id).subscribe({
      next: async (blob) => {
        this.liberarObjectUrl();
        const tipo = (libro.archivoTipo || blob.type || '').toLowerCase();

        if (tipo.startsWith('text/')) {
          this.textoLectura.set(await blob.text());
        } else if (tipo === 'application/pdf') {
          const url = URL.createObjectURL(blob);
          this.objectUrlActual = url;
          this.blobRawUrl.set(url);
          this.pdfLecturaUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
        } else if (tipo.startsWith('image/')) {
          const url = URL.createObjectURL(blob);
          this.objectUrlActual = url;
          this.imagenLecturaUrl.set(url);
        }
        this.cargandoLectura.set(false);
      },
      error: (err) => {
        this.errorLectura.set(extraerMensajeError(err, 'No se pudo cargar el archivo adjunto.'));
        this.cargandoLectura.set(false);
      },
    });
  }

  private liberarObjectUrl(): void {
    if (this.objectUrlActual) {
      URL.revokeObjectURL(this.objectUrlActual);
      this.objectUrlActual = null;
    }
  }
}
