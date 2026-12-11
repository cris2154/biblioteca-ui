import { Component, ElementRef, signal, viewChild } from '@angular/core';

/**
 * Diálogo de confirmación basado en el elemento nativo <dialog> (showModal):
 * el navegador gestiona el foco, la tecla Esc, el fondo inerte y el retorno de foco.
 */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    <dialog #dialog class="confirm-dialog" aria-labelledby="confirm-title" (close)="alCerrar()">
      <h1 id="confirm-title">{{ titulo() }}</h1>
      <p>{{ mensaje() }}</p>
      <form method="dialog" class="dialog-actions">
        <button class="btn btn-secondary" value="cancelar" autofocus>Cancelar</button>
        <button class="btn btn-danger" value="confirmar">{{ textoConfirmar() }}</button>
      </form>
    </dialog>
  `,
})
export class ConfirmDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly titulo = signal('');
  protected readonly mensaje = signal('');
  protected readonly textoConfirmar = signal('Eliminar');
  private resolver: ((valor: boolean) => void) | null = null;

  preguntar(titulo: string, mensaje: string, textoConfirmar = 'Eliminar'): Promise<boolean> {
    this.titulo.set(titulo);
    this.mensaje.set(mensaje);
    this.textoConfirmar.set(textoConfirmar);
    const el = this.dialog().nativeElement;
    el.returnValue = '';
    el.showModal();
    return new Promise<boolean>((resolve) => (this.resolver = resolve));
  }

  protected alCerrar(): void {
    const el = this.dialog().nativeElement;
    const confirmado = el.returnValue === 'confirmar';
    el.returnValue = '';
    this.resolver?.(confirmado);
    this.resolver = null;
  }
}
