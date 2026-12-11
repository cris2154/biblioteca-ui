import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AutorRequest } from '../../core/models';
import { AutorService } from '../../core/services/autor.service';
import { NotificacionService, extraerErroresCampo } from '../../core/services/notificacion.service';
import { AriaInvalid } from '../../shared/aria-invalid';
import { FieldError } from '../../shared/field-error';

const ANIO_ACTUAL = new Date().getFullYear();

@Component({
  selector: 'app-autor-form',
  imports: [ReactiveFormsModule, RouterLink, FieldError, AriaInvalid],
  templateUrl: './autor-form.html',
})
export class AutorForm implements OnInit {
  readonly id = input<string>();

  private readonly autorService = inject(AutorService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly router = inject(Router);

  protected readonly guardando = signal(false);
  protected readonly anioActual = ANIO_ACTUAL;

  protected readonly form = inject(FormBuilder).group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    nacionalidad: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    anioNacimiento: [null as number | null, [Validators.min(1400), Validators.max(ANIO_ACTUAL)]],
    biografia: ['', Validators.maxLength(500)],
  });

  get esEdicion(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    if (this.esEdicion) {
      this.autorService.obtener(Number(this.id())).subscribe({
        next: (autor) =>
          this.form.patchValue({
            nombre: autor.nombre,
            nacionalidad: autor.nacionalidad,
            anioNacimiento: autor.anioNacimiento,
            biografia: autor.biografia ?? '',
          }),
        error: (err) => {
          this.notificaciones.errorHttp(err);
          this.router.navigate(['/autores']);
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
    const valores = this.form.getRawValue();
    const request: AutorRequest = {
      nombre: valores.nombre ?? '',
      nacionalidad: valores.nacionalidad ?? '',
      anioNacimiento: valores.anioNacimiento ?? null,
      biografia: valores.biografia || null,
    };
    const operacion = this.esEdicion
      ? this.autorService.actualizar(Number(this.id()), request)
      : this.autorService.crear(request);

    operacion.subscribe({
      next: (autor) => {
        this.notificaciones.exito(`Autor "${autor.nombre}" ${this.esEdicion ? 'actualizado' : 'registrado'} correctamente.`);
        this.router.navigate(['/autores']);
      },
      error: (err) => {
        this.guardando.set(false);
        for (const [campo, mensaje] of Object.entries(extraerErroresCampo(err))) {
          this.form.get(campo)?.setErrors({ servidor: mensaje });
        }
        this.notificaciones.errorHttp(err, 'No se pudo guardar el autor.');
      },
    });
  }
}
