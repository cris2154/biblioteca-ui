import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, forkJoin } from 'rxjs';
import { GeneroLibro, GeneroOption, Libro, ResumenBiblioteca } from '../../core/models';
import { LibroService } from '../../core/services/libro.service';
import { NotificacionService, extraerMensajeError } from '../../core/services/notificacion.service';
import { formatearBytes } from '../../core/utils/image-optimizer';

const SKELETON_SLOTS = [1, 2, 3, 4, 5, 6];

@Component({
  selector: 'app-portal',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './portal.html',
})
export class Portal implements OnInit {
  private readonly libroService = inject(LibroService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly skeletonSlots = SKELETON_SLOTS;
  protected readonly libros = signal<Libro[]>([]);
  protected readonly generos = signal<GeneroOption[]>([]);
  protected readonly resumen = signal<ResumenBiblioteca | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly procesandoId = signal<number | null>(null);
  protected readonly estadoCarga = signal('');

  protected readonly busqueda = new FormControl('', { nonNullable: true });
  protected readonly generoActivo = signal<GeneroLibro | ''>('');
  protected readonly soloDisponibles = signal(false);
  protected readonly soloConLectura = signal(false);

  private ultimoMensajeCarga = '';
  private timerCarga: ReturnType<typeof setTimeout> | null = null;
  private readonly busquedaTexto = signal('');

  protected readonly librosVisibles = computed(() => {
    const filtroTexto = this.busquedaTexto();
    const genero = this.generoActivo();
    const disponibles = this.soloDisponibles();
    const conLectura = this.soloConLectura();

    return this.libros().filter((libro) => {
      if (genero && libro.genero !== genero) return false;
      if (disponibles && !libro.disponible) return false;
      if (conLectura && !libro.tieneArchivo) return false;
      if (filtroTexto) {
        const t = filtroTexto.toLowerCase();
        const coincide =
          libro.titulo.toLowerCase().includes(t) ||
          libro.autorNombre.toLowerCase().includes(t) ||
          libro.isbn.toLowerCase().includes(t);
        if (!coincide) return false;
      }
      return true;
    });
  });

  protected readonly lecturasDestacadas = computed(() =>
    this.libros()
      .filter((l) => l.tieneArchivo)
      .slice(0, 3),
  );

  ngOnInit(): void {
    this.busqueda.valueChanges.pipe(debounceTime(180)).subscribe((v) => this.busquedaTexto.set(v.trim()));
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.iniciarEstadoCarga('Cargando catálogo de la biblioteca…');
    forkJoin({
      resumen: this.libroService.resumen(),
      generos: this.libroService.generos(),
      libros: this.libroService.listar(),
    }).subscribe({
      next: ({ resumen, generos, libros }) => {
        this.resumen.set(resumen);
        this.generos.set(generos);
        this.libros.set(libros);
        this.finalizarCarga();
      },
      error: (err) => {
        this.error.set(extraerMensajeError(err));
        this.finalizarCarga();
      },
    });
  }

  protected seleccionarColeccion(genero: GeneroLibro | ''): void {
    this.generoActivo.set(genero);
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected portadaSrc(libro: Libro): string {
    return this.libroService.portadaUrl(libro);
  }

  protected archivoDownloadUrl(libro: Libro): string {
    return this.libroService.archivoUrl(libro.id, true);
  }

  protected etiquetaArchivo(libro: Libro): string {
    if (!libro.archivoTipo) return 'Archivo';
    if (libro.archivoTipo === 'application/pdf') return 'PDF';
    if (libro.archivoTipo.startsWith('text/')) return 'Lectura';
    if (libro.archivoTipo.startsWith('image/')) return 'Imagen';
    return 'Archivo';
  }

  protected tamano(bytes: number | null): string {
    return formatearBytes(bytes);
  }

  protected prestar(libro: Libro): void {
    this.procesandoId.set(libro.id);
    this.libroService.prestar(libro.id).subscribe({
      next: (actualizado) => {
        this.libros.update((lista) => lista.map((l) => (l.id === actualizado.id ? actualizado : l)));
        this.libroService.resumen().subscribe((r) => this.resumen.set(r));
        this.notificaciones.exito(`Préstamo registrado: "${libro.titulo}". Quedan ${actualizado.stock}.`);
      },
      error: (err) => this.notificaciones.errorHttp(err),
      complete: () => this.procesandoId.set(null),
    });
  }

  protected limpiar(): void {
    this.busqueda.setValue('');
    this.busquedaTexto.set('');
    this.generoActivo.set('');
    this.soloDisponibles.set(false);
    this.soloConLectura.set(false);
  }

  private iniciarEstadoCarga(mensaje: string): void {
    if (this.timerCarga) clearTimeout(this.timerCarga);
    this.timerCarga = setTimeout(() => {
      const texto = mensaje === this.ultimoMensajeCarga ? `${mensaje}\u00A0` : mensaje;
      this.ultimoMensajeCarga = texto;
      this.estadoCarga.set(texto);
    }, 80);
  }

  private finalizarCarga(): void {
    if (this.timerCarga) clearTimeout(this.timerCarga);
    this.cargando.set(false);
    this.estadoCarga.set('');
  }
}
