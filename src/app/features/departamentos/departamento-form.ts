import { Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, of, switchMap } from 'rxjs';
import {
  Departamento,
  ESTADOS_DEPARTAMENTO,
  Edificio,
  EstadoDepartamento,
} from '../../core/models';
import { DepartamentoService } from '../../core/services/departamento.service';
import { EdificioService } from '../../core/services/edificio.service';
import {
  NotificacionService,
  aplicarErroresFormulario,
} from '../../core/services/notificacion.service';
import { formatearBytes, optimizarImagenParaWeb } from '../../core/utils/image-optimizer';
import { AriaInvalid } from '../../shared/aria-invalid';
import { FieldError } from '../../shared/field-error';

@Component({
  selector: 'app-departamento-form',
  imports: [ReactiveFormsModule, RouterLink, FieldError, AriaInvalid],
  templateUrl: './departamento-form.html',
})
export class DepartamentoForm implements OnInit {
  readonly id = input<string | undefined>();
  readonly embebido = input(false);
  readonly guardado = output<Departamento>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly deptoService = inject(DepartamentoService);
  private readonly edificioService = inject(EdificioService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly esEdicion = signal(false);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly edificios = signal<Edificio[]>([]);
  protected readonly deptoActual = signal<Departamento | null>(null);
  protected readonly estados = ESTADOS_DEPARTAMENTO;

  protected readonly optimizandoFoto = signal(false);
  protected readonly fotoWebp = signal<File | null>(null);
  protected readonly fotoPreviewUrl = signal<string | null>(null);
  protected readonly infoFotoWebp = signal<string | null>(null);
  protected readonly documentoArchivo = signal<File | null>(null);
  protected readonly errorServidor = signal<string | null>(null);

  private previewObjectUrl: string | null = null;

  protected readonly form = this.fb.group({
    idEdificio: this.fb.control<number | null>(null, [Validators.required]),
    cantidadHabitaciones: [2, [Validators.required, Validators.min(1), Validators.max(20), Validators.pattern(/^\d+$/)]],
    cantidadBanos: [1, [Validators.required, Validators.min(1), Validators.max(15), Validators.pattern(/^\d+$/)]],
    precioAlquiler: [1800, [Validators.required, Validators.min(1), Validators.max(999999.99), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    estado: this.fb.control<EstadoDepartamento>('DISPONIBLE', [Validators.required]),
    descripcion: ['', [Validators.maxLength(1200)]],
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.limpiarPreviewUrl());
  }

  ngOnInit(): void {
    const idParam = this.id();
    const idNum = idParam ? Number(idParam) : null;
    this.esEdicion.set(Boolean(idNum));

    this.edificioService.listar().subscribe({
      next: (listaEdificios) => {
        this.edificios.set(listaEdificios);
        if (idNum) {
          this.cargarDepartamento(idNum);
        } else {
          if (listaEdificios.length > 0 && this.form.controls.idEdificio.value === null) {
            this.form.controls.idEdificio.setValue(listaEdificios[0].idEdificio);
          }
          this.cargando.set(false);
        }
      },
      error: (err) => {
        this.cargando.set(false);
        this.notificaciones.errorHttp(err);
      },
    });
  }

  protected async onFotoSeleccionada(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const archivo = inputEl.files?.[0];
    if (!archivo) return;

    this.optimizandoFoto.set(true);
    try {
      const opt = await optimizarImagenParaWeb(archivo, { maxAncho: 1200, maxAlto: 1200, calidad: 0.82 });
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

  protected onDocumentoSeleccionado(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const archivo = inputEl.files?.[0] ?? null;
    this.documentoArchivo.set(archivo);
  }

  protected eliminarFotoGuardada(): void {
    const actual = this.deptoActual();
    if (!actual) return;
    this.guardando.set(true);
    this.deptoService.eliminarFoto(actual.idDepartamento).subscribe({
      next: () => {
        this.deptoActual.set({ ...actual, tieneFoto: false, fotoVersion: null });
        this.notificaciones.exito('Foto eliminada de la base de datos.');
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.guardando.set(false),
    });
  }

  protected eliminarDocumentoGuardado(): void {
    const actual = this.deptoActual();
    if (!actual) return;
    this.guardando.set(true);
    this.deptoService.eliminarDocumento(actual.idDepartamento).subscribe({
      next: () => {
        this.deptoActual.set({
          ...actual,
          tieneDocumento: false,
          documentoNombre: null,
          documentoTipo: null,
          documentoTamano: null,
        });
        this.notificaciones.exito('Ficha digital eliminada.');
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.guardando.set(false),
    });
  }

  protected fotoActualUrl(depto: Departamento): string {
    return this.deptoService.fotoUrl(depto);
  }

  protected docDownloadUrl(depto: Departamento): string {
    return this.deptoService.documentoUrl(depto.idDepartamento, true);
  }

  protected tamano(bytes: number | null): string {
    return formatearBytes(bytes);
  }

  recargarEdificios(seleccionarId?: number): void {
    this.edificioService.listar().subscribe({
      next: (listaEdificios) => {
        this.edificios.set(listaEdificios);
        if (seleccionarId) {
          this.form.controls.idEdificio.setValue(seleccionarId);
        } else if (listaEdificios.length > 0 && this.form.controls.idEdificio.value === null) {
          this.form.controls.idEdificio.setValue(listaEdificios[0].idEdificio);
        }
      },
      error: () => {},
    });
  }

  protected guardar(): void {
    this.errorServidor.set(null);
    if (this.form.invalid || this.form.controls.idEdificio.value === null) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      idEdificio: Number(raw.idEdificio),
      cantidadHabitaciones: Number(raw.cantidadHabitaciones),
      cantidadBanos: Number(raw.cantidadBanos),
      precioAlquiler: Number(raw.precioAlquiler),
      estado: raw.estado,
      descripcion: raw.descripcion.trim() || null,
    };

    this.guardando.set(true);
    const actual = this.deptoActual();
    const peticion$ = actual
      ? this.deptoService.actualizar(actual.idDepartamento, payload)
      : this.deptoService.crear(payload);

    peticion$
      .pipe(switchMap((guardado) => this.subirAdjuntosPendientes(guardado)))
      .subscribe({
        next: (final) => {
          this.guardando.set(false);
          this.errorServidor.set(null);
          this.notificaciones.exito(
            actual
              ? `Departamento #${final.idDepartamento} actualizado.`
              : `Departamento #${final.idDepartamento} registrado.`,
          );
          if (this.embebido()) {
            this.reiniciarFormulario(final.idEdificio);
            this.recargarEdificios(final.idEdificio);
            this.guardado.emit(final);
          } else {
            this.router.navigate(['/departamentos', final.idDepartamento]);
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

  protected reiniciarFormulario(edificioId?: number): void {
    this.form.reset({
      idEdificio: edificioId ?? this.edificios()[0]?.idEdificio ?? null,
      cantidadHabitaciones: 2,
      cantidadBanos: 1,
      precioAlquiler: 1800,
      estado: 'DISPONIBLE',
      descripcion: '',
    });
    this.quitarFotoSeleccionada();
    this.documentoArchivo.set(null);
    this.errorServidor.set(null);
  }

  private subirAdjuntosPendientes(depto: Departamento): Observable<Departamento> {
    const foto = this.fotoWebp();
    const doc = this.documentoArchivo();

    let flujo$: Observable<Departamento> = of(depto);
    if (foto) {
      flujo$ = flujo$.pipe(switchMap((d) => this.deptoService.subirFoto(d.idDepartamento, foto)));
    }
    if (doc) {
      flujo$ = flujo$.pipe(switchMap((d) => this.deptoService.subirDocumento(d.idDepartamento, doc)));
    }
    return flujo$;
  }

  private cargarDepartamento(id: number): void {
    this.deptoService.obtener(id).subscribe({
      next: (depto) => {
        this.deptoActual.set(depto);
        this.form.patchValue({
          idEdificio: depto.idEdificio,
          cantidadHabitaciones: depto.cantidadHabitaciones,
          cantidadBanos: depto.cantidadBanos,
          precioAlquiler: depto.precioAlquiler,
          estado: depto.estado,
          descripcion: depto.descripcion ?? '',
        });
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.notificaciones.errorHttp(err);
        this.router.navigate(['/departamentos']);
      },
    });
  }

  private limpiarPreviewUrl(): void {
    if (this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
  }
}
