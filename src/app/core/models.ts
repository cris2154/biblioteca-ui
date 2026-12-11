export type GeneroLibro =
  | 'NOVELA'
  | 'CIENCIA_FICCION'
  | 'HISTORIA'
  | 'TECNOLOGIA'
  | 'POESIA'
  | 'ENSAYO'
  | 'FANTASIA';

export interface Autor {
  id: number;
  nombre: string;
  nacionalidad: string;
  anioNacimiento: number | null;
  biografia: string | null;
  totalLibros: number;
  creadoEn: string;
}

export interface AutorRequest {
  nombre: string;
  nacionalidad: string;
  anioNacimiento: number | null;
  biografia: string | null;
}

export interface Libro {
  id: number;
  titulo: string;
  isbn: string;
  anioPublicacion: number;
  genero: GeneroLibro;
  generoEtiqueta: string;
  stock: number;
  disponible: boolean;
  autorId: number;
  autorNombre: string;
  sinopsis: string | null;
  tienePortada: boolean;
  portadaVersion: string | null;
  tieneArchivo: boolean;
  archivoNombre: string | null;
  archivoTipo: string | null;
  archivoTamano: number | null;
  creadoEn: string;
  actualizadoEn: string;
}

export interface LibroRequest {
  titulo: string;
  isbn: string;
  anioPublicacion: number;
  genero: GeneroLibro;
  stock: number;
  autorId: number;
  sinopsis?: string | null;
}

export interface LibroFiltros {
  q?: string;
  genero?: GeneroLibro | '';
  autorId?: number | null;
  soloDisponibles?: boolean;
}

export interface GeneroOption {
  codigo: GeneroLibro;
  etiqueta: string;
}

export interface ResumenBiblioteca {
  totalLibros: number;
  librosDisponibles: number;
  totalEjemplares: number;
  totalAutores: number;
  librosConLectura: number;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors: Record<string, string>;
}
