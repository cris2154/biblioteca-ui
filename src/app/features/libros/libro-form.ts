import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Autor, GeneroLibro, GeneroOption, LibroRequest } from '../../core/models';
import { AutorService } from '../../core/services/autor.service';
import { LibroService } from '../../core/services/libro.service';
import { NotificacionService, extraerErroresCampo } from '../../core/services/notificacion.service';
import { AriaInvalid } from '../../shared/aria-invalid';
import { FieldError } from '../../shared/field-error';

const ANIO_ACTUAL = new Date().getFullYear();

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
  private readonly router = inject(Router);

  protected readonly autores = signal<Autor[]>([]);
  protected readonly generos = signal<GeneroOption[]>([]);
  protected readonly guardando = signal(false);
  protected readonly anioActual = ANIO_ACTUAL;

  protected readonly form = inject(FormBuilder).group({
    titulo: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(180)]],
    isbn: ['', [Validators.required, Validators.pattern(/^[0-9Xx-]{10,20}$/)]],
    anioPublicacion: [null as number | null, [Validators.required, Validators.min(1450), Validators.max(ANIO_ACTUAL)]],
    genero: ['' as GeneroLibro | '', Validators.required],
    stock: [1 as number | null, [Validators.required, Validators.min(0), Validators.max(9999)]],
    autorId: [null as number | null, Validators.required],
  });

  get esEdicion(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    this.libroService.generos().subscribe((g) => this.generos.set(g));
    this.autorService.listar().subscribe((a) => this.autores.set(a));

    if (this.esEdicion) {
      this.libroService.obtener(Number(this.id())).subscribe({
        next: (libro) =>
          this.form.patchValue({
            titulo: libro.titulo,
            isbn: libro.isbn,
            anioPublicacion: libro.anioPublicacion,
            genero: libro.genero,
            stock: libro.stock,
            autorId: libro.autorId,
          }),
        error: (err) => {
          this.notificaciones.errorHttp(err);
          this.router.navigate(['/libros']);
        },
      });
    }
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    const request = this.form.getRawValue() as LibroRequest;
    const operacion = this.esEdicion
      ? this.libroService.actualizar(Number(this.id()), request)
      : this.libroService.crear(request);

    operacion.subscribe({
      next: (libro) => {
        this.notificaciones.exito(`Libro "${libro.titulo}" ${this.esEdicion ? 'actualizado' : 'registrado'} correctamente.`);
        this.router.navigate(['/libros']);
      },
      error: (err) => {
        this.guardando.set(false);
        this.aplicarErroresServidor(extraerErroresCampo(err));
        this.notificaciones.errorHttp(err, 'No se pudo guardar el libro.');
      },
    });
  }

  private aplicarErroresServidor(errores: Record<string, string>): void {
    for (const [campo, mensaje] of Object.entries(errores)) {
      this.form.get(campo)?.setErrors({ servidor: mensaje });
    }
  }
}
