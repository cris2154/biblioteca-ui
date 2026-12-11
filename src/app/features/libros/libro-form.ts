import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { Autor, GeneroLibro, GeneroOption, Libro, LibroRequest } from '../../core/models';
import { AutorService } from '../../core/services/autor.service';
import { LibroService } from '../../core/services/libro.service';
import { NotificacionService, extraerErroresCampo } from '../../core/services/notificacion.service';
import { ImagenOptimizada, formatearBytes, optimizarImagenParaWeb } from '../../core/utils/image-optimizer';
import { AriaInvalid } from '../../shared/aria-invalid';
import { FieldError } from '../../shared/field-error';

const ANIO_ACTUAL = new Date().getFullYear();
const MAX_LECTURA_BYTES = 3 * 1024 * 1024;

@Component({
  selector: 'app-libro-form',
  imports: [ReactiveFormsModule, RouterLink, FieldError, AriaInvalid],
  templateUrl: './libro-form.html',
})
export class LibroForm implements OnInit {
  /** Parámetro de ruta (:id) enlazado automáticamente con withComponentInputBinding. */
  readonly id = input<string>();

  private readonly libroService = inject(LibroService);
  private readonly autorService = inject(AutorService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly autores = signal<Autor[]>([]);
  protected readonly generos = signal<GeneroOption[]>([]);
  protected readonly libroActual = signal<Libro | null>(null);
  protected readonly guardando = signal(false);
  protected readonly procesandoPortada = signal(false);
  protected readonly procesandoArchivo = signal(false);
  protected readonly anioActual = ANIO_ACTUAL;

  protected readonly portadaNueva = signal<ImagenOptimizada | null>(null);
  protected readonly archivoNuevo = signal<{ file: File; nota: string } | null>(null);

  protected readonly form = inject(FormBuilder).group({
    titulo: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(180)]],
    isbn: ['', [Validators.required, Validators.pattern(/^[0-9Xx-]{10,20}$/)]],
    anioPublicacion: [null as number | null, [Validators.required, Validators.min(1450), Validators.max(ANIO_ACTUAL)]],
    genero: ['' as GeneroLibro | '', Validators.required],
    stock: [1 as number | null, [Validators.required, Validators.min(0), Validators.max(9999)]],
    autorId: [null as number | null, Validators.required],
    sinopsis: ['', Validators.maxLength(1500)],
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.limpiarPreviewPortada());
  }

  get esEdicion(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    this.libroService.generos().subscribe((g) => this.generos.set(g));
    this.autorService.listar().subscribe((a) => this.autores.set(a));

    if (this.esEdicion) {
      this.libroService.obtener(Number(this.id())).subscribe({
        next: (libro) => {
          this.libroActual.set(libro);
          this.form.patchValue({
            titulo: libro.titulo,
            isbn: libro.isbn,
            anioPublicacion: libro.anioPublicacion,
            genero: libro.genero,
            stock: libro.stock,
            autorId: libro.autorId,
            sinopsis: libro.sinopsis ?? '',
          });
        },
        error: (err) => {
          this.notificaciones.errorHttp(err);
          this.router.navigate(['/libros']);
        },
      });
    }
  }

  protected portadaExistenteUrl(libro: Libro, download = false): string {
    return this.libroService.portadaUrl(libro, download);
  }

  protected archivoExistenteUrl(libro: Libro): string {
    return this.libroService.archivoUrl(libro.id, true);
  }

  protected tamano(bytes: number | null | undefined): string {
    return formatearBytes(bytes);
  }

  protected async alElegirPortada(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.notificaciones.error('Selecciona una imagen válida para la portada.');
      inputEl.value = '';
      return;
    }

    this.procesandoPortada.set(true);
    try {
      const optimizada = await optimizarImagenParaWeb(file, {
        maxAncho: 720,
        maxAlto: 1080,
        calidad: 0.82,
      });
      this.limpiarPreviewPortada();
      this.portadaNueva.set(optimizada);
    } catch {
      this.notificaciones.error('No se pudo procesar la imagen seleccionada.');
    } finally {
      this.procesandoPortada.set(false);
    }
  }

  protected descartarPortadaNueva(): void {
    this.limpiarPreviewPortada();
    this.portadaNueva.set(null);
  }

  protected async alElegirArchivo(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      this.procesandoArchivo.set(true);
      try {
        const optimizada = await optimizarImagenParaWeb(file, {
          maxAncho: 1280,
          maxAlto: 1600,
          calidad: 0.84,
        });
        URL.revokeObjectURL(optimizada.previewUrl);
        this.archivoNuevo.set({
          file: optimizada.file,
          nota: `Imagen optimizada a ${optimizada.esWebp ? 'WebP' : 'JPEG'}: ${formatearBytes(optimizada.originalBytes)} → ${formatearBytes(optimizada.optimizadoBytes)}`,
        });
      } catch {
        this.notificaciones.error('No se pudo convertir la imagen adjunta.');
      } finally {
        this.procesandoArchivo.set(false);
      }
      return;
    }

    if (file.size > MAX_LECTURA_BYTES) {
      this.notificaciones.error('El archivo supera el límite de 3 MB.');
      inputEl.value = '';
      return;
    }

    const nombreLower = file.name.toLowerCase();
    const valido =
      file.type === 'application/pdf' ||
      file.type.startsWith('text/') ||
      nombreLower.endsWith('.pdf') ||
      nombreLower.endsWith('.txt') ||
      nombreLower.endsWith('.md');

    if (!valido) {
      this.notificaciones.error('Formato no permitido. Usa PDF, TXT, MD o imagen.');
      inputEl.value = '';
      return;
    }

    this.archivoNuevo.set({
      file,
      nota: `Listo para subir: ${file.name} (${formatearBytes(file.size)})`,
    });
  }

  protected descartarArchivoNuevo(): void {
    this.archivoNuevo.set(null);
  }

  protected eliminarPortadaGuardada(): void {
    const actual = this.libroActual();
    if (!actual) return;
    this.libroService.eliminarPortada(actual.id).subscribe({
      next: () => {
        this.libroActual.update((l) => (l ? { ...l, tienePortada: false, portadaVersion: null } : null));
        this.notificaciones.exito('Portada eliminada.');
      },
      error: (err) => this.notificaciones.errorHttp(err),
    });
  }

  protected eliminarArchivoGuardado(): void {
    const actual = this.libroActual();
    if (!actual) return;
    this.libroService.eliminarArchivo(actual.id).subscribe({
      next: () => {
        this.libroActual.update((l) =>
          l ? { ...l, tieneArchivo: false, archivoNombre: null, archivoTipo: null, archivoTamano: null } : null,
        );
        this.notificaciones.exito('Archivo adjunto eliminado.');
      },
      error: (err) => this.notificaciones.errorHttp(err),
    });
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    const valores = this.form.getRawValue();
    const request: LibroRequest = {
      titulo: valores.titulo ?? '',
      isbn: valores.isbn ?? '',
      anioPublicacion: Number(valores.anioPublicacion),
      genero: valores.genero as GeneroLibro,
      stock: Number(valores.stock),
      autorId: Number(valores.autorId),
      sinopsis: valores.sinopsis?.trim() || null,
    };

    const operacion = this.esEdicion
      ? this.libroService.actualizar(Number(this.id()), request)
      : this.libroService.crear(request);

    operacion
      .pipe(
        switchMap((libro) => {
          const subidas: Observable<Libro>[] = [];
          const portada = this.portadaNueva();
          const archivo = this.archivoNuevo();
          if (portada) subidas.push(this.libroService.subirPortada(libro.id, portada.file));
          if (archivo) subidas.push(this.libroService.subirArchivo(libro.id, archivo.file));
          return subidas.length ? forkJoin(subidas).pipe(switchMap(() => of(libro))) : of(libro);
        }),
      )
      .subscribe({
        next: (libro) => {
          this.notificaciones.exito(
            `Libro "${libro.titulo}" ${this.esEdicion ? 'actualizado' : 'registrado'} correctamente.`,
          );
          this.router.navigate(['/libros', libro.id]);
        },
        error: (err) => {
          this.guardando.set(false);
          this.aplicarErroresServidor(extraerErroresCampo(err));
          this.notificaciones.errorHttp(err, 'No se pudo guardar el libro o sus archivos.');
        },
      });
  }

  private aplicarErroresServidor(errores: Record<string, string>): void {
    for (const [campo, mensaje] of Object.entries(errores)) {
      this.form.get(campo)?.setErrors({ servidor: mensaje });
    }
  }

  private limpiarPreviewPortada(): void {
    const actual = this.portadaNueva();
    if (actual) {
      URL.revokeObjectURL(actual.previewUrl);
    }
  }
}
