import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  Departamento,
  ESTADOS_DEPARTAMENTO,
  Edificio,
  EstadoDepartamento,
  ResumenInmuebles,
  claseBadgeEstado,
} from '../../core/models';
import { DepartamentoService } from '../../core/services/departamento.service';
import { EdificioService } from '../../core/services/edificio.service';
import { NotificacionService } from '../../core/services/notificacion.service';

@Component({
  selector: 'app-portal',
  imports: [RouterLink, FormsModule, CurrencyPipe],
  templateUrl: './portal.html',
})
export class Portal implements OnInit {
  private readonly deptoService = inject(DepartamentoService);
  private readonly edificioService = inject(EdificioService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly edificios = signal<Edificio[]>([]);
  protected readonly departamentos = signal<Departamento[]>([]);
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

  protected cargarTodo(): void {
    this.cargando.set(true);
    forkJoin({
      edificios: this.edificioService.listar(),
      departamentos: this.deptoService.listar(),
      resumen: this.deptoService.resumen(),
    }).subscribe({
      next: ({ edificios, departamentos, resumen }) => {
        this.edificios.set(edificios);
        this.departamentos.set(departamentos);
        this.resumen.set(resumen);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.notificaciones.errorHttp(err);
      },
    });
  }

  protected seleccionarEstado(estado: 'TODOS' | EstadoDepartamento): void {
    this.filtroEstado.set(estado);
  }

  protected seleccionarEdificio(idEdificio: number | ''): void {
    this.filtroEdificio.set(this.filtroEdificio() === idEdificio ? '' : idEdificio);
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
        this.refrescarResumen();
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
        this.refrescarResumen();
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

  private refrescarResumen(): void {
    this.deptoService.resumen().subscribe({
      next: (r) => this.resumen.set(r),
      error: () => {},
    });
  }
}
