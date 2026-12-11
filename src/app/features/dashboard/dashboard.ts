import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  Departamento,
  Edificio,
  ResumenInmuebles,
  claseBadgeEstado,
} from '../../core/models';
import { DepartamentoService } from '../../core/services/departamento.service';
import { EdificioService } from '../../core/services/edificio.service';
import { NotificacionService } from '../../core/services/notificacion.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly deptoService = inject(DepartamentoService);
  private readonly edificioService = inject(EdificioService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly resumen = signal<ResumenInmuebles | null>(null);
  protected readonly edificios = signal<Edificio[]>([]);
  protected readonly departamentos = signal<Departamento[]>([]);
  protected readonly cargando = signal(true);

  protected readonly skeletonStats = [1, 2, 3, 4, 5];

  protected readonly recientes = computed(() => this.departamentos().slice(0, 6));
  protected readonly enMantenimiento = computed(() =>
    this.departamentos().filter((d) => d.estado === 'MANTENIMIENTO' || d.estado === 'RESERVADO'),
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    forkJoin({
      resumen: this.deptoService.resumen(),
      edificios: this.edificioService.listar(),
      departamentos: this.deptoService.listar(),
    }).subscribe({
      next: ({ resumen, edificios, departamentos }) => {
        this.resumen.set(resumen);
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

  protected porcentajeOcupacion(e: Edificio): number {
    if (e.cantidadDepartamentos <= 0) return 0;
    return Math.min(100, Math.round((e.departamentosRegistrados / e.cantidadDepartamentos) * 100));
  }

  protected badge(estado: Departamento['estado']): string {
    return claseBadgeEstado(estado);
  }
}
