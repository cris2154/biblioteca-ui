import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';
import { Autor } from '../../core/models';
import { AutorService } from '../../core/services/autor.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';

@Component({
  selector: 'app-autor-list',
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialog],
  templateUrl: './autor-list.html',
})
export class AutorList implements OnInit {
  private readonly autorService = inject(AutorService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);

  protected readonly skeletonRows = [1, 2, 3, 4];
  protected readonly autores = signal<Autor[]>([]);
  protected readonly cargando = signal(true);
  protected readonly busqueda = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    this.busqueda.valueChanges.pipe(debounceTime(300)).subscribe(() => this.cargar());
    this.cargar();
  }

  private cargar(): void {
    this.cargando.set(true);
    this.autorService.listar(this.busqueda.value).subscribe({
      next: (autores) => {
        this.autores.set(autores);
        this.cargando.set(false);
      },
      error: (err) => {
        this.notificaciones.errorHttp(err, 'No se pudo cargar el listado de autores.');
        this.cargando.set(false);
      },
    });
  }

  protected async eliminar(autor: Autor): Promise<void> {
    const confirmado = await this.confirmDialog().preguntar(
      '¿Eliminar autor?',
      `Se eliminará a "${autor.nombre}". Solo es posible si no tiene libros asociados.`,
    );
    if (!confirmado) return;

    this.autorService.eliminar(autor.id).subscribe({
      next: () => {
        this.autores.update((lista) => lista.filter((a) => a.id !== autor.id));
        this.notificaciones.exito(`Autor "${autor.nombre}" eliminado.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
    });
  }
}
