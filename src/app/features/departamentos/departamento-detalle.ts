import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import {
  Departamento,
  EstadoDepartamento,
  RegistroLog,
  claseBadgeEstado,
  resolverTabTeclado,
} from '../../core/models';
import { ActividadService } from '../../core/services/actividad.service';
import { DepartamentoService } from '../../core/services/departamento.service';
import { NotificacionService, extraerMensajeError } from '../../core/services/notificacion.service';
import { formatearBytes } from '../../core/utils/image-optimizer';

export type DetalleTab = 'documento' | 'edificio' | 'logs';

@Component({
  selector: 'app-departamento-detalle',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './departamento-detalle.html',
})
export class DepartamentoDetalle implements OnInit {
  readonly id = input.required<string>();

  private readonly deptoService = inject(DepartamentoService);
  private readonly actividadService = inject(ActividadService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly tabActivo = signal<DetalleTab>('documento');
  protected readonly ordenTabs: readonly DetalleTab[] = ['documento', 'edificio', 'logs'];

  protected readonly depto = signal<Departamento | null>(null);
  protected readonly logsDepto = signal<RegistroLog[]>([]);
  protected readonly cargando = signal(true);
  protected readonly procesando = signal(false);

  protected readonly cargandoDoc = signal(false);
  protected readonly errorDoc = signal<string | null>(null);
  protected readonly textoDoc = signal<string | null>(null);
  protected readonly imagenDocUrl = signal<string | null>(null);
  protected readonly pdfDocUrl = signal<SafeResourceUrl | null>(null);
  protected readonly blobRawUrl = signal<string | null>(null);
  protected readonly tamanoFuente = signal(16);

  private objectUrlActual: string | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.liberarObjectUrl());
  }

  ngOnInit(): void {
    this.cargarDepartamento(Number(this.id()));
  }

  protected seleccionarTab(tab: DetalleTab): void {
    this.tabActivo.set(tab);
  }

  protected onTabKeydown(event: KeyboardEvent): void {
    const siguiente = resolverTabTeclado(event, this.ordenTabs, this.tabActivo());
    if (siguiente) {
      this.tabActivo.set(siguiente);
    }
  }

  protected fotoSrc(depto: Departamento, download = false): string {
    return this.deptoService.fotoUrl(depto, download);
  }

  protected docDownloadUrl(depto: Departamento): string {
    return this.deptoService.documentoUrl(depto.idDepartamento, true);
  }

  protected logExportUrl(): string {
    return this.actividadService.exportarUrl();
  }

  protected badgeEstado(estado: EstadoDepartamento): string {
    return claseBadgeEstado(estado);
  }

  protected tamano(bytes: number | null): string {
    return formatearBytes(bytes);
  }

  protected ajustarFuente(delta: number): void {
    this.tamanoFuente.update((s) => Math.min(24, Math.max(13, s + delta)));
  }

  protected alquilar(): void {
    const actual = this.depto();
    if (!actual) return;
    this.procesando.set(true);
    this.deptoService.alquilar(actual.idDepartamento).subscribe({
      next: (d) => {
        this.depto.set(d);
        this.cargarLogsRelacionados(d);
        this.notificaciones.exito(`Departamento #${d.idDepartamento} marcado como Alquilado.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesando.set(false),
    });
  }

  protected liberar(): void {
    const actual = this.depto();
    if (!actual) return;
    this.procesando.set(true);
    this.deptoService.liberar(actual.idDepartamento).subscribe({
      next: (d) => {
        this.depto.set(d);
        this.cargarLogsRelacionados(d);
        this.notificaciones.exito(`Departamento #${d.idDepartamento} liberado (Disponible).`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesando.set(false),
    });
  }

  private cargarDepartamento(id: number): void {
    this.cargando.set(true);
    this.deptoService.obtener(id).subscribe({
      next: (d) => {
        this.depto.set(d);
        this.cargando.set(false);
        this.cargarLogsRelacionados(d);
        if (d.tieneDocumento) {
          this.cargarDocumento(d);
        }
      },
      error: (err) => {
        this.notificaciones.errorHttp(err);
        this.router.navigate(['/']);
      },
    });
  }

  private cargarLogsRelacionados(d: Departamento): void {
    this.actividadService.listar().subscribe({
      next: (todos) => {
        this.logsDepto.set(
          todos.filter(
            (l) =>
              l.entidadId === d.idDepartamento ||
              (l.entidadId === d.idEdificio && l.modulo === 'EDIFICIO') ||
              l.referencia.includes(d.edificioDireccion),
          ),
        );
      },
      error: () => {},
    });
  }

  private cargarDocumento(depto: Departamento): void {
    this.cargandoDoc.set(true);
    this.errorDoc.set(null);
    this.deptoService.obtenerDocumentoBlob(depto.idDepartamento).subscribe({
      next: async (blob) => {
        this.liberarObjectUrl();
        const tipo = (depto.documentoTipo || blob.type || '').toLowerCase();

        if (tipo.startsWith('text/')) {
          this.textoDoc.set(await blob.text());
        } else if (tipo === 'application/pdf') {
          const url = URL.createObjectURL(blob);
          this.objectUrlActual = url;
          this.blobRawUrl.set(url);
          this.pdfDocUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
        } else if (tipo.startsWith('image/')) {
          const url = URL.createObjectURL(blob);
          this.objectUrlActual = url;
          this.imagenDocUrl.set(url);
        }
        this.cargandoDoc.set(false);
      },
      error: (err) => {
        this.errorDoc.set(extraerMensajeError(err, 'No se pudo cargar el documento adjunto.'));
        this.cargandoDoc.set(false);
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
