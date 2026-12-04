export interface UsuarioSesion {
  nombre: string;
  rol: string;
  fechaInicio?: string;
}

const CLAVE_STORAGE = 'finanzas_claras_usuario';

export function obtenerUsuarioActual(): UsuarioSesion | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CLAVE_STORAGE);
    if (!raw) return null;
    return JSON.parse(raw) as UsuarioSesion;
  } catch {
    return null;
  }
}

export function guardarUsuarioActual(usuario: UsuarioSesion): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(usuario));
  } catch {}
}

export function eliminarUsuarioActual(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CLAVE_STORAGE);
  } catch {}
}

export function estaAutenticado(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(obtenerUsuarioActual());
}
