'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { obtenerUsuarioActual, eliminarUsuarioActual, UsuarioSesion } from '@/lib/auth';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    setUsuario(obtenerUsuarioActual());
    setCargado(true);
  }, [pathname]);

  const handleCerrarSesion = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}

    eliminarUsuarioActual();
    setUsuario(null);
    router.push('/login');
    router.refresh();
  };

  const esPaginaLogin = pathname === '/login';

  return (
    <header className="layout-header" role="banner">
      <div className="layout-nav-container">
        {/* Logotipo */}
        <Link href="/" className="logo-area" aria-label="Finanzas Claras - Inicio">
          <div className="logo-icono" aria-hidden="true">
            FC
          </div>
          <div>
            <span className="logo-titulo">Finanzas Claras</span>
            <span className="badge-modo-local" style={{ marginLeft: '0.5rem' }}>
              Modo Local Demostración
            </span>
          </div>
        </Link>

        {/* Menú de navegación */}
        {!esPaginaLogin && (
          <nav aria-label="Navegación principal" role="navigation">
            <ul className="nav-links">
              <li>
                <Link
                  href="/"
                  className="nav-enlace"
                  aria-current={pathname === '/' || pathname === '/mi-mes' ? 'page' : undefined}
                >
                  Mi mes
                </Link>
              </li>
              <li>
                <Link
                  href="/importar"
                  className="nav-enlace"
                  aria-current={pathname.startsWith('/importar') ? 'page' : undefined}
                >
                  Importar movimientos
                </Link>
              </li>
              <li>
                <Link
                  href="/compartir"
                  className="nav-enlace"
                  aria-current={pathname === '/compartir' ? 'page' : undefined}
                >
                  Compartir mi mes
                </Link>
              </li>
            </ul>
          </nav>
        )}

        {/* Área de usuario / Login */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {cargado && usuario ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span
                className="badge badge-neutro"
                style={{
                  fontSize: '0.88rem',
                  padding: '0.3rem 0.65rem',
                  textTransform: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <span aria-hidden="true">👤</span>
                <strong>{usuario.nombre}</strong>
              </span>
              <button
                type="button"
                className="btn btn-secundario btn-sm"
                onClick={handleCerrarSesion}
                title="Cerrar sesión actual"
                style={{ fontSize: '0.85rem' }}
              >
                Cerrar sesión
              </button>
            </div>
          ) : (
            !esPaginaLogin && (
              <Link href="/login" className="btn btn-primario btn-sm" style={{ fontSize: '0.9rem' }}>
                Iniciar sesión
              </Link>
            )
          )}
        </div>
      </div>
    </header>
  );
}
