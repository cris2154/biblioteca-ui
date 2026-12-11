import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ApiError } from '../models';

export type TipoNotificacion = 'exito' | 'error';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  mensaje: string;
}

/** Mensajes breves (toasts) para informar el resultado de las operaciones. */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private secuencia = 0;
  readonly notificaciones = signal<Notificacion[]>([]);

  exito(mensaje: string): void {
    this.agregar('exito', mensaje);
  }

  error(mensaje: string): void {
    this.agregar('error', mensaje);
  }

  errorHttp(err: unknown, porDefecto = 'Ocurrió un error inesperado.'): void {
    this.error(extraerMensajeError(err, porDefecto));
  }

  cerrar(id: number): void {
    this.notificaciones.update((lista) => lista.filter((n) => n.id !== id));
  }

  private agregar(tipo: TipoNotificacion, mensaje: string): void {
    const id = ++this.secuencia;
    this.notificaciones.update((lista) => [...lista, { id, tipo, mensaje }]);
    setTimeout(() => this.cerrar(id), 5000);
  }
}

export function extraerMensajeError(err: unknown, porDefecto = 'Ocurrió un error inesperado.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor. Verifique que la API esté en ejecución.';
    }
    const body = err.error as Partial<ApiError> | null;
    if (body?.message) return body.message;
  }
  return porDefecto;
}

export function extraerErroresCampo(err: unknown): Record<string, string> {
  if (err instanceof HttpErrorResponse && err.status === 400) {
    return (err.error as Partial<ApiError> | null)?.fieldErrors ?? {};
  }
  return {};
}

export function aplicarErroresFormulario(form: FormGroup, err: unknown): string | null {
  const errores = extraerErroresCampo(err);
  for (const [campo, msg] of Object.entries(errores)) {
    const control = form.get(campo);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), servidor: msg });
      control.markAsTouched();
    }
  }
  const cuerpo = err instanceof HttpErrorResponse ? (err.error as Partial<ApiError> | null) : null;
  if (err instanceof HttpErrorResponse && (err.status === 400 || err.status === 409)) {
    return cuerpo?.message ?? extraerMensajeError(err);
  }
  return err instanceof HttpErrorResponse && err.status === 0
    ? extraerMensajeError(err)
    : null;
}
