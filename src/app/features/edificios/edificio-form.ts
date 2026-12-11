import { Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { of, switchMap } from 'rxjs';
import { Edificio } from '../../core/models';
import { EdificioService } from '../../core/services/edificio.service';
import {
  NotificacionService,
  aplicarErroresFormulario,
} from '../../core/services/notificacion.service';
import { formatearBytes, optimizarImagenParaWeb } from '../../core/utils/image-optimizer';
import { AriaInvalid } from '../../shared/aria-invalid';
import { FieldError } from '../../shared/field-error';

@Component({
  selector: 'app-edificio-form',
  imports: [ReactiveFormsModule, RouterLink, FieldError, AriaInvalid],
  templateUrl: './edificio-form.html',
})
export class EdificioForm implements OnInit {
  readonly id = input<string | undefined>();
  readonly embebido = input(false);
  readonly guardado = output<Edificio>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly edificioService = inject(EdificioService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly esEdicion = signal(false);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly edificioActual = signal<Edificio | null>(null);

  protected readonly optimizandoFoto = signal(false);
  protected readonly fotoWebp = signal<File | null>(null);
  protected readonly fotoPreviewUrl = signal<string | null>(null);
  protected readonly infoFotoWebp = signal<string | null>(null);
  protected readonly errorServidor = signal<string | null>(null);
  private previewObjectUrl: string | null = null;

  protected readonly form = this.fb.group({
    direccion: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(180)]],
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9+()\s-]{6,25}$/)]],
    encargado: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    cantidadDepartamentos: [8, [Validators.required, Validators.min(1), Validators.max(500), Validators.pattern(/^\d+$/)]],
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.limpiarPreviewUrl());
  }

  ngOnInit(): void {
    const idParam = this.id();
    const idNum = idParam ? Number(idParam) : null;
    if (!idNum) return;

    this.esEdicion.set(true);
    this.cargando.set(true);
    this.edificioService.obtener(idNum).subscribe({
      next: (edificio) => {
        this.edificioActual.set(edificio);
        this.form.patchValue({
          direccion: edificio.direccion,
          telefono: edificio.telefono,
          encargado: edificio.encargado,
          cantidadDepartamentos: edificio.cantidadDepartamentos,
        });
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.notificaciones.errorHttp(err);
        this.router.navigate(['/edificios']);
      },
    });
  }

  protected async onFotoSeleccionada(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const archivo = inputEl.files?.[0];
    if (!archivo) return;

    this.optimizandoFoto.set(true);
    try {
      const opt = await optimizarImagenParaWeb(archivo, { maxAncho: 1200, maxAlto: 900, calidad: 0.82 });
      this.limpiarPreviewUrl();
      this.previewObjectUrl = opt.previewUrl;
      this.fotoWebp.set(opt.file);
      this.fotoPreviewUrl.set(opt.previewUrl);
      this.infoFotoWebp.set(
        `Convertida a ${opt.esWebp ? 'WebP' : 'JPEG'} (${opt.ancho}×${opt.alto}px): ${formatearBytes(opt.originalBytes)} → ${formatearBytes(opt.optimizadoBytes)}`,
      );
    } catch (err) {
      this.notificaciones.error(err instanceof Error ? err.message : 'No se pudo optimizar la imagen.');
      inputEl.value = '';
    } finally {
      this.optimizandoFoto.set(false);
    }
  }

  protected quitarFotoSeleccionada(): void {
    this.limpiarPreviewUrl();
    this.fotoWebp.set(null);
    this.fotoPreviewUrl.set(null);
    this.infoFotoWebp.set(null);
  }

  protected eliminarFotoGuardada(): void {
    const actual = this.edificioActual();
    if (!actual) return;
    this.guardando.set(true);
    this.edificioService.eliminarFoto(actual.idEdificio).subscribe({
      next: () => {
        this.edificioActual.set({ ...actual, tieneFoto: false, fotoVersion: null });
        this.notificaciones.exito('Foto del edificio eliminada.');
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.guardando.set(false),
    });
  }

  protected fotoActualUrl(edificio: Edificio): string {
    return this.edificioService.fotoUrl(edificio);
  }

  protected guardar(): void {
    this.errorServidor.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      direccion: raw.direccion.trim(),
      telefono: raw.telefono.trim(),
      encargado: raw.encargado.trim(),
      cantidadDepartamentos: Number(raw.cantidadDepartamentos),
    };

    this.guardando.set(true);
    const actual = this.edificioActual();
    const peticion$ = actual
      ? this.edificioService.actualizar(actual.idEdificio, payload)
      : this.edificioService.crear(payload);

    peticion$
      .pipe(
        switchMap((guardado) => {
          const foto = this.fotoWebp();
          return foto ? this.edificioService.subirFoto(guardado.idEdificio, foto) : of(guardado);
        }),
      )
      .subscribe({
        next: (final) => {
          this.guardando.set(false);
          this.errorServidor.set(null);
          this.notificaciones.exito(
            actual ? `Edificio #${final.idEdificio} actualizado.` : `Edificio #${final.idEdificio} registrado.`,
          );
          if (this.embebido()) {
            this.reiniciarFormulario();
            this.guardado.emit(final);
          } else {
            this.router.navigate(['/edificios']);
          }
        },
        error: (err) => {
          this.guardando.set(false);
          const msg = aplicarErroresFormulario(this.form, err);
          if (msg) this.errorServidor.set(msg);
          this.notificaciones.errorHttp(err);
        },
      });
  }

  protected reiniciarFormulario(): void {
    this.form.reset({
      direccion: '',
      telefono: '',
      encargado: '',
      cantidadDepartamentos: 8,
    });
    this.quitarFotoSeleccionada();
    this.errorServidor.set(null);
  }

  private limpiarPreviewUrl(): void {
    if (this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
  }
}
