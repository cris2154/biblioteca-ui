import { Component, OnInit, inject, input, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';
import { Autor, GeneroLibro, GeneroOption, Libro } from '../../core/models';
import { AutorService } from '../../core/services/autor.service';
import { LibroService } from '../../core/services/libro.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { formatearBytes } from '../../core/utils/image-optimizer';

@Component({
  selector: 'app-libro-list',
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialog],
  templateUrl: './libro-list.html',
})
export class LibroList implements OnInit {
  /** Query param ?autorId= (enlace desde la pantalla de autores). */
  readonly autorId = input<string>();

  private readonly libroService = inject(LibroService);
  private readonly autorService = inject(AutorService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);

  protected readonly skeletonRows = [1, 2, 3, 4, 5];
  protected readonly libros = signal<Libro[]>([]);
  protected readonly autores = signal<Autor[]>([]);
  protected readonly generos = signal<GeneroOption[]>([]);
  protected readonly cargando = signal(true);
  protected readonly procesandoId = signal<number | null>(null);

  protected readonly filtros = inject(FormBuilder).nonNullable.group({
    q: '',
    genero: '' as GeneroLibro | '',
    autorId: 0,
    soloDisponibles: false,
  });

  ngOnInit(): void {
    this.libroService.generos().subscribe((g) => this.generos.set(g));
    this.autorService.listar().subscribe((a) => this.autores.set(a));
    if (this.autorId()) {
      this.filtros.patchValue({ autorId: Number(this.autorId()) }, { emitEvent: false });
    }
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => this.cargar());
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    const { q, genero, autorId, soloDisponibles } = this.filtros.getRawValue();
    this.libroService.listar({ q, genero, autorId: Number(autorId) || null, soloDisponibles }).subscribe({
      next: (libros) => {
        this.libros.set(libros);
        this.cargando.set(false);
      },
      error: (err) => {
        this.notificaciones.errorHttp(err, 'No se pudo cargar el listado de libros.');
        this.cargando.set(false);
      },
    });
  }

  protected limpiarFiltros(): void {
    this.filtros.reset();
  }

  protected portadaSrc(libro: Libro): string {
    return this.libroService.portadaUrl(libro);
  }

  protected archivoUrl(libro: Libro): string {
    return this.libroService.archivoUrl(libro.id, true);
  }

  protected tamano(bytes: number | null): string {
    return formatearBytes(bytes);
  }

  protected prestar(libro: Libro): void {
    this.procesandoId.set(libro.id);
    this.libroService.prestar(libro.id).subscribe({
      next: (actualizado) => {
        this.reemplazar(actualizado);
        this.notificaciones.exito(`Préstamo registrado: "${libro.titulo}". Quedan ${actualizado.stock}.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }

  protected devolver(libro: Libro): void {
    this.procesandoId.set(libro.id);
    this.libroService.devolver(libro.id).subscribe({
      next: (actualizado) => {
        this.reemplazar(actualizado);
        this.notificaciones.exito(`Devolución registrada: "${libro.titulo}".`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }

  protected async eliminar(libro: Libro): Promise<void> {
    const confirmado = await this.confirmDialog().preguntar(
      '¿Eliminar libro?',
      `Se eliminará "${libro.titulo}" del catálogo. Esta acción no se puede deshacer.`,
    );
    if (!confirmado) return;

    this.libroService.eliminar(libro.id).subscribe({
      next: () => {
        this.libros.update((lista) => lista.filter((l) => l.id !== libro.id));
        this.notificaciones.exito(`Libro "${libro.titulo}" eliminado.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
    });
  }

  private reemplazar(actualizado: Libro): void {
    this.libros.update((lista) => lista.map((l) => (l.id === actualizado.id ? actualizado : l)));
  }
}
