import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Libro, ResumenBiblioteca } from '../../core/models';
import { LibroService } from '../../core/services/libro.service';
import { extraerMensajeError } from '../../core/services/notificacion.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly libroService = inject(LibroService);

  protected readonly resumen = signal<ResumenBiblioteca | null>(null);
  protected readonly sinStock = signal<Libro[]>([]);
  protected readonly recientes = signal<Libro[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    forkJoin({
      resumen: this.libroService.resumen(),
      libros: this.libroService.listar(),
    }).subscribe({
      next: ({ resumen, libros }) => {
        this.resumen.set(resumen);
        this.sinStock.set(libros.filter((l) => !l.disponible));
        this.recientes.set(libros.slice(0, 5));
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(extraerMensajeError(err));
        this.cargando.set(false);
      },
    });
  }
}
