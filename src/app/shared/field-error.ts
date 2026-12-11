import { Component, computed, effect, input, signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/**
 * Muestra el mensaje de error de un control solo después de que el usuario
 * interactuó con él (touched) o intentó enviar el formulario.
 * El id generado ("<para>-error") lo enlaza la directiva AriaInvalid vía aria-describedby.
 */
@Component({
  selector: 'app-field-error',
  template: `
    @if (mensaje(); as m) {
      <p class="error-msg invalid-feedback d-block mt-1 mb-0" [id]="para() + '-error'">
        <span role="img" aria-label="Error">⚠️</span> {{ m }}
      </p>
    }
  `,
})
export class FieldError {
  readonly control = input.required<AbstractControl>();
  readonly para = input.required<string>();
  readonly nombre = input('Este campo');
  readonly patron = input('El formato no es válido.');

  /** Se incrementa con cada evento del control para recalcular el mensaje. */
  private readonly version = signal(0);

  constructor() {
    effect((onCleanup) => {
      const sub = this.control().events.subscribe(() => this.version.update((v) => v + 1));
      onCleanup(() => sub.unsubscribe());
    });
  }

  protected readonly mensaje = computed(() => {
    this.version();
    const c = this.control();
    if (!c.invalid || !c.touched || !c.errors) return null;

    const e = c.errors;
    if (e['servidor']) return e['servidor'] as string;
    if (e['required']) return `${this.nombre()} es obligatorio.`;
    if (e['minlength']) return `Debe tener al menos ${e['minlength'].requiredLength} caracteres.`;
    if (e['maxlength']) return `No debe superar los ${e['maxlength'].requiredLength} caracteres.`;
    if (e['min']) return `El valor mínimo permitido es ${e['min'].min}.`;
    if (e['max']) return `El valor máximo permitido es ${e['max'].max}.`;
    if (e['pattern']) return this.patron();
    return 'El valor ingresado no es válido.';
  });
}
