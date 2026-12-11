import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  Departamento,
  Edificio,
  RegistroLog,
  ResumenInmuebles,
  claseBadgeEstado,
  resolverTabTeclado,
} from '../../core/models';
import { ActividadService } from '../../core/services/actividad.service';
import { DepartamentoService } from '../../core/services/departamento.service';
import { EdificioService } from '../../core/services/edificio.service';
import { NotificacionService } from '../../core/services/notificacion.service';

export type PanelTab = 'resumen' | 'logs';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyPipe, DatePipe, FormsModule],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly deptoService = inject(DepartamentoService);
  private readonly edificioService = inject(EdificioService);
  private readonly actividadService = inject(ActividadService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly route = inject(ActivatedRoute);

  protected readonly tabActivo = signal<PanelTab>('resumen');
  protected readonly ordenTabs: readonly PanelTab[] = ['resumen', 'logs'];

  protected readonly resumen = signal<ResumenInmuebles | null>(null);
  protected readonly edificios = signal<Edificio[]>([]);
  protected readonly departamentos = signal<Departamento[]>([]);
  protected readonly logs = signal<RegistroLog[]>([]);
  protected readonly cargando = signal(true);
  protected readonly cargandoLogs = signal(false);

  protected readonly filtroModulo = signal('');
  protected readonly filtroLogTexto = signal('');
  protected readonly simulando = signal(false);

  protected readonly skeletonStats = [1, 2, 3, 4, 5];

  protected readonly recientes = computed(() => this.departamentos().slice(0, 6));
  protected readonly enMantenimiento = computed(() =>
    this.departamentos().filter((d) => d.estado === 'MANTENIMIENTO' || d.estado === 'RESERVADO'),
  );

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((qp) => {
      this.tabActivo.set(qp.get('tab') === 'logs' ? 'logs' : 'resumen');
    });
    this.cargar();
  }

  protected seleccionarTab(tab: PanelTab): void {
    this.tabActivo.set(tab);
  }

  protected onTabKeydown(event: KeyboardEvent): void {
    const siguiente = resolverTabTeclado(event, this.ordenTabs, this.tabActivo());
    if (siguiente) {
      this.tabActivo.set(siguiente);
    }
  }

  protected cargar(): void {
    this.cargando.set(true);
    forkJoin({
      resumen: this.deptoService.resumen(),
      edificios: this.edificioService.listar(),
      departamentos: this.deptoService.listar(),
      logs: this.actividadService.listar(this.filtroModulo(), this.filtroLogTexto()),
    }).subscribe({
      next: ({ resumen, edificios, departamentos, logs }) => {
        this.resumen.set(resumen);
        this.edificios.set(edificios);
        this.departamentos.set(departamentos);
        this.logs.set(logs);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.notificaciones.errorHttp(err);
      },
    });
  }

  protected buscarLogs(): void {
    this.cargandoLogs.set(true);
    this.actividadService.listar(this.filtroModulo(), this.filtroLogTexto()).subscribe({
      next: (lista) => {
        this.logs.set(lista);
        this.cargandoLogs.set(false);
      },
      error: (err) => {
        this.cargandoLogs.set(false);
        this.notificaciones.errorHttp(err);
      },
    });
  }

  protected limpiarLogs(): void {
    this.filtroModulo.set('');
    this.filtroLogTexto.set('');
    this.buscarLogs();
  }

  protected exportarLogsUrl(): string {
    return this.actividadService.exportarUrl(this.filtroModulo(), this.filtroLogTexto());
  }

  protected simularDatos(): void {
    this.simulando.set(true);
    this.actividadService.simular().subscribe({
      next: (res) => {
        this.simulando.set(false);
        this.notificaciones.exito(res.mensaje);
        this.cargar();
      },
      error: (err) => {
        this.simulando.set(false);
        this.notificaciones.errorHttp(err);
      },
    });
  }

  protected porcentajeOcupacion(e: Edificio): number {
    if (e.cantidadDepartamentos <= 0) return 0;
    return Math.min(100, Math.round((e.departamentosRegistrados / e.cantidadDepartamentos) * 100));
  }

  protected badge(estado: Departamento['estado']): string {
    return claseBadgeEstado(estado);
  }
}
