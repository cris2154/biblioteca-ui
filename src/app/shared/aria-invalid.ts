import { AfterViewInit, DestroyRef, Directive, HostAttributeToken, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';

/**
 * Sincroniza aria-invalid, aria-describedby y las clases visuales Bootstrap (is-invalid / is-valid)
 * únicamente después de que el usuario interactúa con el control (touched).
 */
@Directive({
  selector: '[formControlName]',
  host: {
    '[attr.aria-invalid]': 'invalido()',
    '[attr.aria-describedby]': 'describedBy()',
    '[class.is-invalid]': "invalido() === 'true'",
    '[class.is-valid]': 'valido()',
  },
})
export class AriaInvalid implements AfterViewInit {
  private readonly ngControl = inject(NgControl, { self: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly id = inject(new HostAttributeToken('id'), { optional: true });
  private readonly descripcionBase = inject(new HostAttributeToken('aria-describedby'), { optional: true });
  private readonly version = signal(0);

  ngAfterViewInit(): void {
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

  protected readonly valido = computed(() => {
    this.version();
    const c = this.ngControl.control;
    return Boolean(c && c.valid && c.touched);
  });

  protected readonly describedBy = computed(() => {
    const ids = [this.descripcionBase, this.invalido() === 'true' && this.id ? `${this.id}-error` : null];
    return ids.filter(Boolean).join(' ') || null;
  });
}
