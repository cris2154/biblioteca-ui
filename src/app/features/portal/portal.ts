import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  Departamento,
  ESTADOS_DEPARTAMENTO,
  Edificio,
  EstadoDepartamento,
  RegistroLog,
  ResumenInmuebles,
  claseBadgeEstado,
  resolverTabTeclado,
} from '../../core/models';
import { ActividadService } from '../../core/services/actividad.service';
import { DepartamentoService } from '../../core/services/departamento.service';
import { EdificioService } from '../../core/services/edificio.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { DepartamentoForm } from '../departamentos/departamento-form';
import { EdificioForm } from '../edificios/edificio-form';

export type PortalTab = 'catalogo' | 'edificios' | 'formularios' | 'digital' | 'bitacora';

@Component({
  selector: 'app-portal',
  imports: [RouterLink, FormsModule, CurrencyPipe, DatePipe, EdificioForm, DepartamentoForm],
  templateUrl: './portal.html',
})
export class Portal implements OnInit {
  private readonly deptoService = inject(DepartamentoService);
  private readonly edificioService = inject(EdificioService);
  private readonly actividadService = inject(ActividadService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly deptoFormEmb = viewChild(DepartamentoForm);

  protected readonly tabActivo = signal<PortalTab>('catalogo');
  protected readonly ordenTabs: readonly PortalTab[] = [
    'catalogo',
    'edificios',
    'formularios',
    'digital',
    'bitacora',
  ];
  protected readonly simulando = signal(false);

  protected readonly edificios = signal<Edificio[]>([]);
  protected readonly departamentos = signal<Departamento[]>([]);
  protected readonly logsRecientes = signal<RegistroLog[]>([]);
  protected readonly resumen = signal<ResumenInmuebles | null>(null);
  protected readonly cargando = signal(true);

  protected readonly filtroTexto = signal('');
  protected readonly filtroEstado = signal<'TODOS' | EstadoDepartamento>('TODOS');
  protected readonly filtroEdificio = signal<number | ''>('');
  protected readonly procesandoId = signal<number | null>(null);

  protected readonly estadoOpciones = ESTADOS_DEPARTAMENTO;
  protected readonly skeletonArray = [1, 2, 3, 4, 5, 6];
  protected readonly skeletonEdificios = [1, 2, 3, 4];

  protected readonly departamentosFiltrados = computed(() => {
    const q = this.filtroTexto().trim().toLowerCase();
    const est = this.filtroEstado();
    const ed = this.filtroEdificio();

    return this.departamentos().filter((d) => {
      if (est !== 'TODOS' && d.estado !== est) return false;
      if (ed !== '' && d.idEdificio !== Number(ed)) return false;
      if (!q) return true;
      return (
        d.edificioDireccion.toLowerCase().includes(q) ||
        d.edificioEncargado.toLowerCase().includes(q) ||
        (d.descripcion ?? '').toLowerCase().includes(q) ||
        d.estadoEtiqueta.toLowerCase().includes(q) ||
        String(d.idDepartamento) === q
      );
    });
  });

  ngOnInit(): void {
    this.cargarTodo();
  }

  protected seleccionarTab(tab: PortalTab): void {
    this.tabActivo.set(tab);
  }

  protected onTabKeydown(event: KeyboardEvent): void {
    const siguiente = resolverTabTeclado(event, this.ordenTabs, this.tabActivo());
    if (siguiente) {
      this.tabActivo.set(siguiente);
    }
  }

  protected cargarTodo(): void {
    this.cargando.set(true);
    forkJoin({
      edificios: this.edificioService.listar(),
      departamentos: this.deptoService.listar(),
      resumen: this.deptoService.resumen(),
      logs: this.actividadService.listar(),
    }).subscribe({
      next: ({ edificios, departamentos, resumen, logs }) => {
        this.edificios.set(edificios);
        this.departamentos.set(departamentos);
        this.resumen.set(resumen);
        this.logsRecientes.set(logs.slice(0, 12));
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.notificaciones.errorHttp(err);
      },
    });
  }

  protected refrescarLogs(): void {
    this.actividadService.listar().subscribe({
      next: (logs) => this.logsRecientes.set(logs.slice(0, 12)),
      error: (err) => this.notificaciones.errorHttp(err),
    });
  }

  protected logExportUrl(): string {
    return this.actividadService.exportarUrl();
  }

  protected alGuardarEdificioPortal(edificio: Edificio): void {
    this.cargarTodo();
    this.deptoFormEmb()?.recargarEdificios(edificio.idEdificio);
  }

  protected alGuardarDeptoPortal(): void {
    this.cargarTodo();
    this.tabActivo.set('catalogo');
  }

  protected simularDatos(): void {
    this.simulando.set(true);
    this.actividadService.simular().subscribe({
      next: (res) => {
        this.simulando.set(false);
        this.notificaciones.exito(res.mensaje);
        this.cargarTodo();
        this.deptoFormEmb()?.recargarEdificios();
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

  protected seleccionarEstado(estado: 'TODOS' | EstadoDepartamento): void {
    this.filtroEstado.set(estado);
  }

  protected seleccionarEdificioYVerCatalogo(idEdificio: number): void {
    this.filtroEdificio.set(this.filtroEdificio() === idEdificio ? '' : idEdificio);
    this.tabActivo.set('catalogo');
  }

  protected limpiarFiltros(): void {
    this.filtroTexto.set('');
    this.filtroEstado.set('TODOS');
    this.filtroEdificio.set('');
  }

  protected edificioFoto(e: Edificio): string {
    return this.edificioService.fotoUrl(e);
  }

  protected deptoFoto(d: Departamento): string {
    return this.deptoService.fotoUrl(d);
  }

  protected badgeEstado(estado: EstadoDepartamento): string {
    return claseBadgeEstado(estado);
  }

  protected alquilar(depto: Departamento): void {
    this.procesandoId.set(depto.idDepartamento);
    this.deptoService.alquilar(depto.idDepartamento).subscribe({
      next: (actualizado) => {
        this.actualizarListaLocal(actualizado);
        this.refrescarResumenYLogs();
        this.notificaciones.exito(`Departamento #${actualizado.idDepartamento} marcado como Alquilado.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }

  protected liberar(depto: Departamento): void {
    this.procesandoId.set(depto.idDepartamento);
    this.deptoService.liberar(depto.idDepartamento).subscribe({
      next: (actualizado) => {
        this.actualizarListaLocal(actualizado);
        this.refrescarResumenYLogs();
        this.notificaciones.exito(`Departamento #${actualizado.idDepartamento} disponible nuevamente.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }

  private actualizarListaLocal(actualizado: Departamento): void {
    this.departamentos.update((lista) =>
      lista.map((item) => (item.idDepartamento === actualizado.idDepartamento ? actualizado : item)),
    );
  }

  private refrescarResumenYLogs(): void {
    this.deptoService.resumen().subscribe({ next: (r) => this.resumen.set(r), error: () => {} });
    this.refrescarLogs();
  }
}
