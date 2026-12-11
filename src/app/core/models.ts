export type EstadoDepartamento = 'DISPONIBLE' | 'ALQUILADO' | 'RESERVADO' | 'MANTENIMIENTO';

export interface Edificio {
  idEdificio: number;
  direccion: string;
  telefono: string;
  encargado: string;
  cantidadDepartamentos: number;
  departamentosRegistrados: number;
  departamentosDisponibles: number;
  tieneFoto: boolean;
  fotoVersion: string | null;
  creadoEn: string;
}

export interface EdificioRequest {
  direccion: string;
  telefono: string;
  encargado: string;
  cantidadDepartamentos: number;
}

export interface Departamento {
  idDepartamento: number;
  cantidadHabitaciones: number;
  cantidadBanos: number;
  precioAlquiler: number;
  estado: EstadoDepartamento;
  estadoEtiqueta: string;
  idEdificio: number;
  edificioDireccion: string;
  edificioTelefono: string;
  edificioEncargado: string;
  descripcion: string | null;
  tieneFoto: boolean;
  fotoVersion: string | null;
  tieneDocumento: boolean;
  documentoNombre: string | null;
  documentoTipo: string | null;
  documentoTamano: number | null;
  creadoEn: string;
  actualizadoEn: string;
}

export interface DepartamentoRequest {
  cantidadHabitaciones: number;
  cantidadBanos: number;
  precioAlquiler: number;
  estado: EstadoDepartamento;
  idEdificio: number;
  descripcion?: string | null;
}

export interface DepartamentoFiltros {
  q?: string;
  idEdificio?: number | null;
  estado?: EstadoDepartamento | '';
  minHabitaciones?: number | null;
  minBanos?: number | null;
  precioMax?: number | null;
}

export interface EstadoOption {
  codigo: EstadoDepartamento;
  etiqueta: string;
}

export interface ResumenInmuebles {
  totalEdificios: number;
  totalDepartamentos: number;
  departamentosDisponibles: number;
  departamentosAlquilados: number;
  conDocumentoDigital: number;
  precioPromedioDisponible: number;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors: Record<string, string>;
}

export interface RegistroLog {
  id: number;
  modulo: string;
  accion: string;
  entidadId: number | null;
  referencia: string;
  detalle: string;
  nivel: string;
  fechaHora: string;
}

export interface SimulacionResponse {
  edificiosCreados: number;
  departamentosCreados: number;
  edificioDireccion: string;
  mensaje: string;
}

export const ESTADOS_DEPARTAMENTO: readonly { codigo: EstadoDepartamento; etiqueta: string; icono: string }[] = [
  { codigo: 'DISPONIBLE', etiqueta: 'Disponible', icono: 'bi-check-circle' },
  { codigo: 'ALQUILADO', etiqueta: 'Alquilado', icono: 'bi-key' },
  { codigo: 'RESERVADO', etiqueta: 'Reservado', icono: 'bi-bookmark-check' },
  { codigo: 'MANTENIMIENTO', etiqueta: 'Mantenimiento', icono: 'bi-tools' },
];

const BADGE_POR_ESTADO: Record<EstadoDepartamento, string> = {
  DISPONIBLE: 'text-bg-success',
  ALQUILADO: 'text-bg-secondary',
  RESERVADO: 'text-bg-warning',
  MANTENIMIENTO: 'text-bg-danger',
};

export function claseBadgeEstado(estado: EstadoDepartamento): string {
  return BADGE_POR_ESTADO[estado] ?? 'text-bg-secondary';
}

/** Calcula el siguiente tab al pulsar flechas horizontales dentro de un tablist ARIA. */
export function resolverTabTeclado<T extends string>(
  event: KeyboardEvent,
  orden: readonly T[],
  actual: T,
): T | null {
  const idx = orden.indexOf(actual);
  if (idx < 0) return null;
  let destino: number | null = null;
  if (event.key === 'ArrowRight') destino = (idx + 1) % orden.length;
  else if (event.key === 'ArrowLeft') destino = (idx - 1 + orden.length) % orden.length;
  else if (event.key === 'Home') destino = 0;
  else if (event.key === 'End') destino = orden.length - 1;
  if (destino === null) return null;
  event.preventDefault();
  const list = (event.currentTarget as HTMLElement)?.closest('[role="tablist"]');
  const botones = list?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  botones?.[destino]?.focus();
  return orden[destino];
}
