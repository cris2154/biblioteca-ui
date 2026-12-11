import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Edificio } from '../../core/models';
import { EdificioService } from '../../core/services/edificio.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';

@Component({
  selector: 'app-edificio-list',
  imports: [RouterLink, FormsModule, ConfirmDialog],
  templateUrl: './edificio-list.html',
})
export class EdificioList implements OnInit {
  private readonly edificioService = inject(EdificioService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly dialogo = viewChild.required(ConfirmDialog);

  protected readonly edificios = signal<Edificio[]>([]);
  protected readonly cargando = signal(true);
  protected readonly q = signal('');
  protected readonly procesandoId = signal<number | null>(null);
  protected readonly skeletonRows = [1, 2, 3, 4];

  ngOnInit(): void {
    this.buscar();
  }

  protected buscar(): void {
    this.cargando.set(true);
    this.edificioService.listar(this.q()).subscribe({
      next: (lista) => {
        this.edificios.set(lista);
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
    this.buscar();
  }

  protected fotoUrl(edificio: Edificio): string {
    return this.edificioService.fotoUrl(edificio);
  }

  protected async eliminar(edificio: Edificio): Promise<void> {
    const ok = await this.dialogo().preguntar(
      'Eliminar edificio',
      `¿Seguro que deseas eliminar el edificio #${edificio.idEdificio} ("${edificio.direccion}")?`,
    );
    if (!ok) return;

    this.procesandoId.set(edificio.idEdificio);
    this.edificioService.eliminar(edificio.idEdificio).subscribe({
      next: () => {
        this.edificios.update((lista) =>
          lista.filter((item) => item.idEdificio !== edificio.idEdificio),
        );
        this.notificaciones.exito(`Edificio #${edificio.idEdificio} eliminado.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }
}
