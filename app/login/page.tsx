'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { guardarUsuarioActual } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();

  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensajeGlobal, setMensajeGlobal] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  // Validación local inmediata
  const validarCampos = () => {
    const nuevosErrores: Record<string, string> = {};

    if (!usuario.trim()) {
      nuevosErrores.usuario = 'Por favor ingresa tu usuario o correo electrónico.';
    } else if (usuario.trim().length < 3) {
      nuevosErrores.usuario = 'El usuario debe contener al menos 3 caracteres.';
    }

    if (!password) {
      nuevosErrores.password = 'Por favor ingresa tu contraseña.';
    } else if (password.length < 4) {
      nuevosErrores.password = 'La contraseña debe tener al menos 4 caracteres.';
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensajeGlobal(null);

    if (!validarCampos()) return;

    setCargando(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.exito) {
        if (data.errores) {
          setErrores(data.errores);
        }
        setMensajeGlobal(data.mensaje || 'Credenciales inválidas. Por favor intenta de nuevo.');
        setCargando(false);
        return;
      }

      // Guardar sesión en cliente
      guardarUsuarioActual(data.usuario);

      // Redirigir a Mi mes
      router.push('/');
      router.refresh();
    } catch {
      setMensajeGlobal('Error de comunicación con el servidor. Verifica tu conexión.');
      setCargando(false);
    }
  };

  // Botón para autocompletar credenciales demo
  const handleAutocompletarDemo = () => {
    setUsuario('admin');
    setPassword('admin');
    setErrores({});
    setMensajeGlobal(null);
  };

  return (
    <div style={{ maxWidth: '440px', margin: '2.5rem auto' }}>
      <div
        className="tarjeta"
        style={{
          padding: '2.25rem 2rem',
          borderRadius: 'var(--radio-lg)',
          boxShadow: 'var(--sombra-md)',
        }}
      >
        {/* Cabecera del formulario */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            style={{
              width: '3.5rem',
              height: '3.5rem',
              background: 'linear-gradient(135deg, #7baea6, #5a9187)',
              color: '#ffffff',
              borderRadius: 'var(--radio-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.75rem',
              fontWeight: 700,
              margin: '0 auto 0.75rem',
              boxShadow: 'var(--sombra-sm)',
              fontFamily: 'var(--fuente-cursiva)',
            }}
            aria-hidden="true"
          >
            FC
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-texto-primario)' }}>
            Iniciar sesión
          </h1>
          <p style={{ color: 'var(--color-texto-mutado)', fontSize: '0.95rem', marginTop: '0.25rem' }}>
            Accede a tu panel financiero de Finanzas Claras
          </p>
        </div>

        {/* Tarjeta de ayuda con credenciales demo */}
        <div
          style={{
            backgroundColor: 'var(--color-fondo)',
            border: '1px solid var(--color-borde)',
            borderRadius: 'var(--radio-md)',
            padding: '0.85rem 1rem',
            marginBottom: '1.5rem',
            fontSize: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, color: 'var(--color-texto-secundario)', fontFamily: 'var(--fuente-cursiva)', fontSize: '1rem' }}>
              💡 Acceso demostración
            </span>
            <button
              type="button"
              className="btn btn-secundario btn-sm"
              onClick={handleAutocompletarDemo}
              style={{ fontSize: '0.82rem', padding: '0.2rem 0.55rem' }}
            >
              Autocompletar
            </button>
          </div>
          <p style={{ color: 'var(--color-texto-mutado)', marginTop: '0.35rem', fontSize: '0.85rem' }}>
            Usuario: <code>admin</code> · Contraseña: <code>admin</code>
          </p>
        </div>

        {/* Alerta de error global */}
        {mensajeGlobal && (
          <div className="alerta alerta-error" role="alert" style={{ marginBottom: '1.25rem' }}>
            <span className="alerta-icono" aria-hidden="true">
              ⚠️
            </span>
            <div className="alerta-contenido">
              <p>{mensajeGlobal}</p>
            </div>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} noValidate>
          {/* Campo Usuario */}
          <div className="campo-grupo">
            <label htmlFor="campo-usuario" className="campo-etiqueta">
              Usuario o Correo
            </label>
            <input
              id="campo-usuario"
              type="text"
              autoComplete="username"
              className="campo-control"
              placeholder="Ej. admin"
              value={usuario}
              onChange={(e) => {
                setUsuario(e.target.value);
                if (errores.usuario) {
                  setErrores((prev) => ({ ...prev, usuario: '' }));
                }
              }}
              aria-invalid={Boolean(errores.usuario)}
              aria-describedby={errores.usuario ? 'error-usuario' : undefined}
              required
            />
            {errores.usuario && (
              <span id="error-usuario" style={{ color: 'var(--color-error-texto)', fontSize: '0.85rem', fontWeight: 600 }}>
                {errores.usuario}
              </span>
            )}
          </div>

          {/* Campo Contraseña */}
          <div className="campo-grupo" style={{ marginBottom: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="campo-password" className="campo-etiqueta">
                Contraseña
              </label>
              <button
                type="button"
                onClick={() => setMostrarPassword(!mostrarPassword)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-primario-texto)',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontFamily: 'var(--fuente-cursiva)',
                  fontWeight: 600,
                  padding: 0,
                }}
              >
                {mostrarPassword ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            <input
              id="campo-password"
              type={mostrarPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="campo-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errores.password) {
                  setErrores((prev) => ({ ...prev, password: '' }));
                }
              }}
              aria-invalid={Boolean(errores.password)}
              aria-describedby={errores.password ? 'error-password' : undefined}
              required
            />
            {errores.password && (
              <span id="error-password" style={{ color: 'var(--color-error-texto)', fontSize: '0.85rem', fontWeight: 600 }}>
                {errores.password}
              </span>
            )}
          </div>

          {/* Botón de Enviar */}
          <button
            type="submit"
            className="btn btn-primario btn-lg"
            style={{ width: '100%', fontSize: '1.15rem' }}
            disabled={cargando}
            aria-busy={cargando}
          >
            {cargando ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}
