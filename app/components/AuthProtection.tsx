'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { estaAutenticado } from '@/lib/auth';

export default function AuthProtection({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    const autenticado = estaAutenticado();
    const esRutaLogin = pathname === '/login';

    if (!autenticado && !esRutaLogin) {
      router.push('/login');
    } else if (autenticado && esRutaLogin) {
      router.push('/');
    } else {
      setVerificando(false);
    }
  }, [pathname, router]);

  // Si está redirigiendo, muestra un indicador sutil
  if (verificando && pathname !== '/login') {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <p style={{ color: 'var(--color-texto-mutado)', fontSize: '1.1rem', fontFamily: 'var(--fuente-cursiva)' }}>
          Verificando sesión...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
