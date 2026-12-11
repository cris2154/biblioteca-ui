import { AfterViewInit, DestroyRef, Directive, HostAttributeToken, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';

/**
 * Sincroniza aria-invalid y aria-describedby con el estado visual del control:
 * el error solo se anuncia cuando el usuario ya interactuó con el campo.
 * Se aplica automáticamente a todo elemento con formControlName.
 */
@Directive({
  selector: '[formControlName]',
  host: {
    '[attr.aria-invalid]': 'invalido()',
    '[attr.aria-describedby]': 'describedBy()',
  },
})
export class AriaInvalid implements AfterViewInit {
  private readonly ngControl = inject(NgControl, { self: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly id = inject(new HostAttributeToken('id'), { optional: true });
  private readonly descripcionBase = inject(new HostAttributeToken('aria-describedby'), { optional: true });
  private readonly version = signal(0);

  ngAfterViewInit(): void {
    // El control queda enlazado tras ngOnChanges de FormControlName.
    this.ngControl.control?.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.version.update((v) => v + 1));
    this.version.update((v) => v + 1);
  }

  protected readonly invalido = computed(() => {
    this.version();
    const c = this.ngControl.control;
    return c ? String(c.invalid && c.touched) : 'false';
  });

  protected readonly describedBy = computed(() => {
    const ids = [this.descripcionBase, this.invalido() === 'true' && this.id ? `${this.id}-error` : null];
    return ids.filter(Boolean).join(' ') || null;
  });
}
