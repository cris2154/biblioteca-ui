import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  Departamento,
  ESTADOS_DEPARTAMENTO,
  Edificio,
  EstadoDepartamento,
  claseBadgeEstado,
} from '../../core/models';
import { DepartamentoService } from '../../core/services/departamento.service';
import { EdificioService } from '../../core/services/edificio.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';

@Component({
  selector: 'app-departamento-list',
  imports: [RouterLink, FormsModule, CurrencyPipe, ConfirmDialog],
  templateUrl: './departamento-list.html',
})
export class DepartamentoList implements OnInit {
  private readonly deptoService = inject(DepartamentoService);
  private readonly edificioService = inject(EdificioService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly route = inject(ActivatedRoute);

  private readonly dialogo = viewChild.required(ConfirmDialog);

  protected readonly departamentos = signal<Departamento[]>([]);
  protected readonly edificios = signal<Edificio[]>([]);
  protected readonly cargando = signal(true);
  protected readonly procesandoId = signal<number | null>(null);

  protected readonly q = signal('');
  protected readonly idEdificio = signal<number | ''>('');
  protected readonly estado = signal<EstadoDepartamento | ''>('');
  protected readonly minHabitaciones = signal<number | null>(null);
  protected readonly precioMax = signal<number | null>(null);

  protected readonly estados = ESTADOS_DEPARTAMENTO;
  protected readonly skeletonRows = [1, 2, 3, 4, 5];

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const edParam = qp.get('idEdificio');
    if (edParam && !Number.isNaN(Number(edParam))) {
      this.idEdificio.set(Number(edParam));
    }
    const estParam = qp.get('estado') as EstadoDepartamento | null;
    if (estParam) {
      this.estado.set(estParam);
    }
    this.cargarInicial();
  }

  protected cargarInicial(): void {
    this.cargando.set(true);
    forkJoin({
      edificios: this.edificioService.listar(),
      departamentos: this.deptoService.listar(this.filtrosActuales()),
    }).subscribe({
      next: ({ edificios, departamentos }) => {
        this.edificios.set(edificios);
        this.departamentos.set(departamentos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.notificaciones.errorHttp(err);
      },
    });
  }

  protected buscar(): void {
    this.cargando.set(true);
    this.deptoService.listar(this.filtrosActuales()).subscribe({
      next: (lista) => {
        this.departamentos.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.notificaciones.errorHttp(err);
      },
    });
  }

  protected limpiar(): void {
    this.q.set('');
    this.idEdificio.set('');
    this.estado.set('');
    this.minHabitaciones.set(null);
    this.precioMax.set(null);
    this.buscar();
  }

  protected fotoUrl(depto: Departamento): string {
    return this.deptoService.fotoUrl(depto);
  }

  protected badge(estado: EstadoDepartamento): string {
    return claseBadgeEstado(estado);
  }

  protected alquilar(depto: Departamento): void {
    this.procesandoId.set(depto.idDepartamento);
    this.deptoService.alquilar(depto.idDepartamento).subscribe({
      next: (actualizado) => {
        this.actualizarItem(actualizado);
        this.notificaciones.exito(`Departamento #${actualizado.idDepartamento} alquilado.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }

  protected liberar(depto: Departamento): void {
    this.procesandoId.set(depto.idDepartamento);
    this.deptoService.liberar(depto.idDepartamento).subscribe({
      next: (actualizado) => {
        this.actualizarItem(actualizado);
        this.notificaciones.exito(`Departamento #${actualizado.idDepartamento} marcado como Disponible.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }

  protected async eliminar(depto: Departamento): Promise<void> {
    const ok = await this.dialogo().preguntar(
      'Eliminar departamento',
      `¿Seguro que deseas eliminar el departamento #${depto.idDepartamento} de "${depto.edificioDireccion}"? Se perderán su foto y su ficha adjunta.`,
    );
    if (!ok) return;

    this.procesandoId.set(depto.idDepartamento);
    this.deptoService.eliminar(depto.idDepartamento).subscribe({
      next: () => {
        this.departamentos.update((lista) =>
          lista.filter((item) => item.idDepartamento !== depto.idDepartamento),
        );
        this.notificaciones.exito(`Departamento #${depto.idDepartamento} eliminado.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }

  private actualizarItem(actualizado: Departamento): void {
    this.departamentos.update((lista) =>
      lista.map((item) => (item.idDepartamento === actualizado.idDepartamento ? actualizado : item)),
    );
  }

  private filtrosActuales() {
    return {
      q: this.q(),
      idEdificio: this.idEdificio() === '' ? null : Number(this.idEdificio()),
      estado: this.estado(),
      minHabitaciones: this.minHabitaciones(),
      precioMax: this.precioMax(),
    };
  }
}
