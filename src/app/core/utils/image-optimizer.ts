export interface ImagenOptimizada {
  file: File;
  previewUrl: string;
  originalBytes: number;
  optimizadoBytes: number;
  ancho: number;
  alto: number;
  esWebp: boolean;
}

/**
 * Redimensiona y convierte cualquier imagen del usuario a WebP en el navegador
 * usando Canvas antes de enviarla al backend, manteniendo la base de datos ligera.
 */
export async function optimizarImagenParaWeb(
  file: File,
  opciones: { maxAncho?: number; maxAlto?: number; calidad?: number } = {},
): Promise<ImagenOptimizada> {
  const maxAncho = opciones.maxAncho ?? 720;
  const maxAlto = opciones.maxAlto ?? 1080;
  const calidad = opciones.calidad ?? 0.82;

  const { origen, anchoOriginal, altoOriginal, liberar } = await cargarImagen(file);
  try {
    const escala = Math.min(1, maxAncho / anchoOriginal, maxAlto / altoOriginal);
    const ancho = Math.max(1, Math.round(anchoOriginal * escala));
    const alto = Math.max(1, Math.round(altoOriginal * escala));

    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('El navegador no permite procesar imágenes en canvas.');
    }
    ctx.drawImage(origen, 0, 0, ancho, alto);

    let blob = await canvasABlob(canvas, 'image/webp', calidad);
    let mime = 'image/webp';
    let ext = 'webp';

    // Respaldo por si el navegador no soporta codificar WebP
    if (!blob || blob.type !== 'image/webp') {
      blob = await canvasABlob(canvas, 'image/jpeg', calidad);
      mime = 'image/jpeg';
      ext = 'jpg';
    }
    if (!blob) {
      throw new Error('No se pudo convertir la imagen.');
    }

    const base = file.name.replace(/\.[^.]+$/, '') || 'imagen';
    const archivoFinal = new File([blob], `${base}.${ext}`, { type: mime });
    const previewUrl = URL.createObjectURL(archivoFinal);

    return {
      file: archivoFinal,
      previewUrl,
      originalBytes: file.size,
      optimizadoBytes: archivoFinal.size,
      ancho,
      alto,
      esWebp: mime === 'image/webp',
    };
  } finally {
    liberar();
  }
}

export function formatearBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 102.4) / 10} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function cargarImagen(
  file: File,
): Promise<{ origen: CanvasImageSource; anchoOriginal: number; altoOriginal: number; liberar: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      origen: bitmap,
      anchoOriginal: bitmap.width,
      altoOriginal: bitmap.height,
      liberar: () => bitmap.close(),
    };
  }
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    el.src = url;
  });
  return {
    origen: img,
    anchoOriginal: img.naturalWidth,
    altoOriginal: img.naturalHeight,
    liberar: () => URL.revokeObjectURL(url),
  };
}

function canvasABlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
