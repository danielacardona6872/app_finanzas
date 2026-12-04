'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MovimientoClasificado,
  MetadatosDeclarados,
  verificar,
  ResultadoVerificacion,
} from '@/lib/importacion';

function formatearMoneda(monto: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(monto);
}

// Ejemplo de prueba predeterminado para la opción avanzada
const DATOS_EJEMPLO_MANUAL = {
  texto: `MOV-101; 2026-11-01; Pago quincena nómina principal cuenta 123456789; 3800000
MOV-102; 2026-11-03; Arriendo mensual de vivienda canon; 1250000
MOV-103; 2026-11-05; Supermercado compra víveres quincena; 480000
MOV-104; 2026-11-08; Pago acueducto agua y energía luz epm; 210000
MOV-105; 2026-11-10; Aporte a fondo de emergencia tranquilidad colchon; 400000
MOV-106; 2026-11-12; Recarga tarjeta metro y pasajes transporte; 110000
MOV-107; 2026-11-15; Restaurante cena familiar y café disfrute; 160000
MOV-108; 2026-11-18; Consignación o transferencia recibida de apoyo; 250000`,
  cantidad: '8',
  ingresos: '4050000',
  gastos: '2610000',
};

export default function ImportarPage() {
  const router = useRouter();

  // Estados principales de importación
  const [movimientos, setMovimientos] = useState<MovimientoClasificado[]>([]);
  const [declarados, setDeclarados] = useState<MetadatosDeclarados>({
    cantidadMovimientos: 0,
    totalIngresos: 0,
    totalGastos: 0,
  });
  const [nombreArchivo, setNombreArchivo] = useState<string | null>(null);

  // Estados de carga y feedback
  const [procesandoPDF, setProcesandoPDF] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  // Estados para opción avanzada de pegado manual
  const [mostrarAvanzado, setMostrarAvanzado] = useState(false);
  const [textoManual, setTextoManual] = useState('');
  const [cantidadManual, setCantidadManual] = useState('');
  const [ingresosManual, setIngresosManual] = useState('');
  const [gastosManual, setGastosManual] = useState('');

  // 1. Manejo de subida y lectura del PDF
  const handleSubirPDF = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcesandoPDF(true);
    setMensajeError(null);
    setMensajeExito(null);

    const formData = new FormData();
    formData.append('pdf', file);

    try {
      // Paso 1: Leer el PDF con la API
      const resPDF = await fetch('/api/importar-pdf', {
        method: 'POST',
        body: formData,
      });

      const dataPDF = await resPDF.json();

      if (!resPDF.ok || !dataPDF.exito) {
        setMensajeError(
          dataPDF.mensaje ||
            'No se pudo leer el archivo PDF. Verifica que sea un extracto con texto digital (no escaneado como imagen).'
        );
        setProcesandoPDF(false);
        e.target.value = '';
        return;
      }

      // Paso 2: Convertir a formato del pipeline oficial y previsualizar
      const rawText = dataPDF.movimientos
        .map(
          (m: { id: string; fecha: string; descripcion: string; monto: number; tipo: string }) =>
            `${m.id}; ${m.fecha}; ${m.descripcion}; ${m.tipo === 'INGRESO' ? '+' : '-'}${m.monto}`
        )
        .join('\n');

      const resPrev = await fetch('/api/importacion/previsualizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText,
          declarados: dataPDF.totales,
        }),
      });

      const dataPrev = await resPrev.json();

      if (!resPrev.ok || !dataPrev.exito) {
        setMensajeError(
          dataPrev.mensaje || 'Error al procesar la clasificación de los movimientos del extracto.'
        );
        setProcesandoPDF(false);
        e.target.value = '';
        return;
      }

      setMovimientos(dataPrev.datos.movimientos);
      setDeclarados(dataPDF.totales);
      setNombreArchivo(file.name);
      e.target.value = '';
    } catch (err) {
      setMensajeError(
        'Error de conexión al procesar el archivo PDF. Verifica que el servidor esté activo.'
      );
    } finally {
      setProcesandoPDF(false);
    }
  };

  // 2. Procesamiento de opción avanzada (manual)
  const handleProcesarManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensajeError(null);

    if (!textoManual.trim()) {
      setMensajeError('Por favor ingresa al menos una línea de movimiento.');
      return;
    }

    const cant = parseInt(cantidadManual, 10);
    const ing = parseFloat(ingresosManual);
    const gas = parseFloat(gastosManual);

    if (isNaN(cant) || cant <= 0 || isNaN(ing) || ing < 0 || isNaN(gas) || gas < 0) {
      setMensajeError('Por favor completa las tres cifras de control con valores numéricos válidos.');
      return;
    }

    setProcesandoPDF(true);

    try {
      const res = await fetch('/api/importacion/previsualizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: textoManual,
          declarados: {
            cantidadMovimientos: cant,
            totalIngresos: ing,
            totalGastos: gas,
          },
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.exito) {
        setMensajeError(data.mensaje || 'Error al procesar los movimientos manuales.');
        setProcesandoPDF(false);
        return;
      }

      setMovimientos(data.datos.movimientos);
      setDeclarados({
        cantidadMovimientos: cant,
        totalIngresos: ing,
        totalGastos: gas,
      });
      setNombreArchivo('Entrada manual de texto');
      setMostrarAvanzado(false);
    } catch (err) {
      setMensajeError('Error de red al procesar el texto.');
    } finally {
      setProcesandoPDF(false);
    }
  };

  // Cargar ejemplo en opción avanzada
  const handleCargarEjemplo = () => {
    setTextoManual(DATOS_EJEMPLO_MANUAL.texto);
    setCantidadManual(DATOS_EJEMPLO_MANUAL.cantidad);
    setIngresosManual(DATOS_EJEMPLO_MANUAL.ingresos);
    setGastosManual(DATOS_EJEMPLO_MANUAL.gastos);
  };

  // 3. Verificación matemática interna de los 4 controles
  const verificacion: ResultadoVerificacion = useMemo(() => {
    return verificar(movimientos, declarados);
  }, [movimientos, declarados]);

  // Mensaje corto si algún control no cuadra
  const mensajeNoCuadra = useMemo(() => {
    if (verificacion.controlesConformes) return null;
    const fallos: string[] = [];
    if (!verificacion.controlA.conforme) {
      fallos.push(
        `Cantidad no coincide (procesados ${verificacion.controlA.calculado} vs ${verificacion.controlA.declarado} del extracto)`
      );
    }
    if (!verificacion.controlB.conforme) {
      fallos.push('Hay identificadores (ID) repetidos');
    }
    if (!verificacion.controlC.conforme) {
      fallos.push('Conteo de IDs únicos difiere de lo declarado');
    }
    if (!verificacion.controlD_Ingresos.conforme) {
      fallos.push(
        `Ingresos: calculados ${formatearMoneda(verificacion.controlD_Ingresos.calculado)} vs ${formatearMoneda(
          verificacion.controlD_Ingresos.declarado
        )} declarados`
      );
    }
    if (!verificacion.controlD_Gastos.conforme) {
      fallos.push(
        `Gastos: calculados ${formatearMoneda(verificacion.controlD_Gastos.calculado)} vs ${formatearMoneda(
          verificacion.controlD_Gastos.declarado
        )} declarados`
      );
    }
    return fallos.join(' · ');
  }, [verificacion]);

  // 4. Separación en dos grupos: «Por revisar» y «Listos»
  const { porRevisar, listos } = useMemo(() => {
    const pend: MovimientoClasificado[] = [];
    const ok: MovimientoClasificado[] = [];
    for (const m of movimientos) {
      if (m.categoria === 'PENDIENTE' || m.estadoClasificacion === 'PENDIENTE') {
        pend.push(m);
      } else {
        ok.push(m);
      }
    }
    return { porRevisar: pend, listos: ok };
  }, [movimientos]);

  // Manejador para asignar categoría a un movimiento
  const handleAsignarCategoria = (id: string, seleccion: string) => {
    setMovimientos((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;

        if (seleccion === 'PENDIENTE') {
          return {
            ...m,
            categoria: 'PENDIENTE',
            subcategoria: null,
            estadoClasificacion: 'PENDIENTE',
          };
        }

        if (seleccion === 'INGRESO') {
          return {
            ...m,
            tipo: 'INGRESO',
            categoria: 'INGRESO',
            subcategoria: null,
            estadoClasificacion: 'CLASIFICADO',
          };
        }

        if (seleccion.startsWith('ESENCIALES:')) {
          const sub = seleccion.split(':')[1] as any;
          return {
            ...m,
            tipo: 'GASTO',
            categoria: 'ESENCIALES',
            subcategoria: sub,
            estadoClasificacion: 'CLASIFICADO',
          };
        }

        if (seleccion.startsWith('AHORRO_INVERSION:')) {
          const sub = seleccion.split(':')[1] as any;
          return {
            ...m,
            tipo: 'GASTO',
            categoria: 'AHORRO_INVERSION',
            subcategoria: sub,
            estadoClasificacion: 'CLASIFICADO',
          };
        }

        if (seleccion === 'DISFRUTE') {
          return {
            ...m,
            tipo: 'GASTO',
            categoria: 'DISFRUTE',
            subcategoria: null,
            estadoClasificacion: 'CLASIFICADO',
          };
        }

        if (seleccion === 'IMPREVISTOS') {
          return {
            ...m,
            tipo: 'GASTO',
            categoria: 'IMPREVISTOS',
            subcategoria: null,
            estadoClasificacion: 'CLASIFICADO',
          };
        }

        return m;
      })
    );
  };

  const obtenerValorSelect = (m: MovimientoClasificado): string => {
    if (m.categoria === 'PENDIENTE') return 'PENDIENTE';
    if (m.categoria === 'INGRESO') return 'INGRESO';
    if (m.categoria === 'ESENCIALES') return `ESENCIALES:${m.subcategoria || 'VIVIENDA'}`;
    if (m.categoria === 'AHORRO_INVERSION') return `AHORRO_INVERSION:${m.subcategoria || 'COLCHON'}`;
    return m.categoria;
  };

  // 5. Guardar mes
  const puedeGuardar =
    movimientos.length > 0 &&
    porRevisar.length === 0 &&
    verificacion.controlesConformes;

  const handleGuardarMes = async () => {
    if (!puedeGuardar) return;

    setGuardando(true);
    setMensajeError(null);

    try {
      const res = await fetch('/api/importacion/aprobar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movimientos,
          declarados,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.exito) {
        setMensajeError(data.mensaje || 'No se pudieron guardar los movimientos.');
        setGuardando(false);
        return;
      }

      setMensajeExito(
        `¡Movimientos guardados con éxito! Se registraron ${data.cantidadGuardada} movimientos. Redirigiendo a Mi mes...`
      );

      setTimeout(() => {
        router.push('/');
      }, 1200);
    } catch (err) {
      setMensajeError('Error de conexión al guardar los movimientos.');
      setGuardando(false);
    }
  };

  const handleReiniciar = () => {
    setMovimientos([]);
    setDeclarados({ cantidadMovimientos: 0, totalIngresos: 0, totalGastos: 0 });
    setNombreArchivo(null);
    setMensajeError(null);
    setMensajeExito(null);
  };

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto' }}>
      {/* Encabezado */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Importar movimientos</h1>
        <p style={{ color: 'var(--color-texto-secundario)', marginTop: '0.25rem' }}>
          Sube tu extracto bancario en PDF. La aplicación clasifica los movimientos y valida que todo cuadre
          automáticamente.
        </p>
      </div>

      {/* Banner de Privacidad */}
      <div className="alerta alerta-privacidad" role="region" aria-label="Aviso de privacidad" style={{ marginBottom: '1.5rem' }}>
        <span className="alerta-icono" aria-hidden="true">
          🛡️
        </span>
        <div className="alerta-contenido">
          <div className="alerta-titulo">Privacidad y seguridad</div>
          <p>
            El PDF se procesa únicamente en la memoria de tu dispositivo y nunca se almacena. Cualquier número
            de 6 o más dígitos se protege automáticamente con <code>***</code> para resguardar cuentas y tarjetas.
          </p>
        </div>
      </div>

      {/* Alertas globales */}
      {mensajeError && (
        <div className="alerta alerta-error" role="alert" style={{ marginBottom: '1.25rem' }}>
          <span className="alerta-icono" aria-hidden="true">
            ⚠️
          </span>
          <div className="alerta-contenido">
            <p>{mensajeError}</p>
          </div>
        </div>
      )}

      {mensajeExito && (
        <div className="alerta alerta-info" role="status" aria-live="polite" style={{ marginBottom: '1.25rem' }}>
          <span className="alerta-icono" aria-hidden="true">
            ✅
          </span>
          <div className="alerta-contenido">
            <p>{mensajeExito}</p>
          </div>
        </div>
      )}

      {/* BOTÓN PRINCIPAL GRANDE: Subir extracto en PDF */}
      <div
        className="tarjeta"
        style={{
          textAlign: 'center',
          padding: '2.5rem 1.5rem',
          border: '2px dashed var(--color-borde-fuerte)',
          backgroundColor: 'var(--color-superficie)',
          marginBottom: '1.75rem',
        }}
      >
        <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }} aria-hidden="true">
          📄
        </div>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          {nombreArchivo ? `Extracto cargado: ${nombreArchivo}` : 'Sube tu extracto bancario en PDF'}
        </h2>
        <p
          style={{
            fontSize: '0.92rem',
            color: 'var(--color-texto-mutado)',
            maxWidth: '520px',
            margin: '0 auto 1.5rem auto',
          }}
        >
          {nombreArchivo
            ? 'Los movimientos y cifras de control han sido leídos. Si deseas cambiar de extracto, puedes seleccionar otro archivo.'
            : 'Elige tu archivo PDF digital (con texto seleccionable, no escaneado como imagen). La aplicación tomará las cifras sola.'}
        </p>

        <div>
          <label
            htmlFor="input-pdf-principal"
            className="btn btn-primario btn-lg"
            style={{
              fontSize: '1.15rem',
              padding: '0.9rem 2.2rem',
              cursor: procesandoPDF ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.65rem',
              boxShadow: 'var(--sombra-md)',
            }}
          >
            <span aria-hidden="true">📄</span>
            {procesandoPDF
              ? 'Leyendo y clasificando...'
              : nombreArchivo
              ? 'Cambiar archivo PDF'
              : 'Subir extracto en PDF'}
          </label>
          <input
            id="input-pdf-principal"
            type="file"
            accept="application/pdf"
            style={{ display: 'none' }}
            onChange={handleSubirPDF}
            disabled={procesandoPDF}
          />
        </div>

        {/* Opción avanzada de pegado manual (escondida por defecto) */}
        <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--color-borde)', paddingTop: '1rem' }}>
          <button
            type="button"
            className="btn btn-secundario btn-sm"
            onClick={() => setMostrarAvanzado(!mostrarAvanzado)}
            aria-expanded={mostrarAvanzado}
            style={{ fontSize: '0.85rem' }}
          >
            ⚙️ {mostrarAvanzado ? 'Ocultar opción avanzada' : 'Opción avanzada: Pegado manual de texto'}
          </button>

          {mostrarAvanzado && (
            <form onSubmit={handleProcesarManual} style={{ textAlign: 'left', marginTop: '1.25rem' }}>
              <div className="campo-grupo">
                <label htmlFor="textoManual" className="campo-etiqueta">
                  Movimientos (un movimiento por línea: ID; fecha; descripción; valor)
                </label>
                <textarea
                  id="textoManual"
                  rows={5}
                  className="campo-textarea"
                  placeholder={`MOV-01; 2026-11-01; Nómina; +3800000\nMOV-02; 2026-11-03; Arriendo; -1250000`}
                  value={textoManual}
                  onChange={(e) => setTextoManual(e.target.value)}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                }}
              >
                <div>
                  <label htmlFor="cantManual" className="campo-etiqueta" style={{ fontSize: '0.85rem' }}>
                    Cantidad movimientos
                  </label>
                  <input
                    id="cantManual"
                    type="number"
                    className="campo-control"
                    placeholder="Ej. 8"
                    value={cantidadManual}
                    onChange={(e) => setCantidadManual(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="ingManual" className="campo-etiqueta" style={{ fontSize: '0.85rem' }}>
                    Total ingresos ($)
                  </label>
                  <input
                    id="ingManual"
                    type="number"
                    className="campo-control"
                    placeholder="Ej. 4050000"
                    value={ingresosManual}
                    onChange={(e) => setIngresosManual(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="gasManual" className="campo-etiqueta" style={{ fontSize: '0.85rem' }}>
                    Total gastos ($)
                  </label>
                  <input
                    id="gasManual"
                    type="number"
                    className="campo-control"
                    placeholder="Ej. 2610000"
                    value={gastosManual}
                    onChange={(e) => setGastosManual(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primario btn-sm">
                  Procesar texto
                </button>
                <button
                  type="button"
                  className="btn btn-secundario btn-sm"
                  onClick={handleCargarEjemplo}
                >
                  Cargar ejemplo
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* RESULTADO Y MOVIMIENTOS CARGADOS */}
      {movimientos.length > 0 && (
        <>
          {/* LÍNEA ÚNICA DE CONTROL (REQUISITO 3) */}
          <div style={{ marginBottom: '1.5rem' }}>
            {verificacion.controlesConformes ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.85rem 1.15rem',
                  backgroundColor: 'var(--color-exito-fondo)',
                  border: '1px solid var(--color-exito-borde)',
                  borderRadius: 'var(--radio-md)',
                  color: 'var(--color-exito-texto)',
                  fontSize: '0.98rem',
                }}
                role="status"
              >
                <span style={{ fontSize: '1.25rem' }} aria-hidden="true">
                  ✅
                </span>
                <div>
                  <strong>Todo cuadra con el extracto</strong>
                  <span style={{ marginLeft: '0.5rem', opacity: 0.9, fontSize: '0.88rem' }}>
                    ({movimientos.length} movimientos | Ingresos:{' '}
                    {formatearMoneda(declarados.totalIngresos)} | Gastos:{' '}
                    {formatearMoneda(declarados.totalGastos)})
                  </span>
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.65rem',
                  padding: '0.85rem 1.15rem',
                  backgroundColor: 'var(--color-error-fondo)',
                  border: '1px solid var(--color-error-borde)',
                  borderRadius: 'var(--radio-md)',
                  color: 'var(--color-error-texto)',
                  fontSize: '0.95rem',
                }}
                role="alert"
              >
                <span style={{ fontSize: '1.25rem', lineHeight: 1 }} aria-hidden="true">
                  ⚠️
                </span>
                <div>
                  <strong>Discrepancia con el extracto:</strong> {mensajeNoCuadra}
                </div>
              </div>
            )}
          </div>

          {/* GRUPO 1: «POR REVISAR» (solo los pendientes de categorización) */}
          <div className="tarjeta" style={{ marginBottom: '1.5rem', borderLeft: '4px solid var(--color-alerta-solido)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-alerta-texto)' }}>
                  Por revisar ({porRevisar.length})
                </h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-texto-mutado)' }}>
                  {porRevisar.length > 0
                    ? 'Movimientos que no coincidieron con una regla automática. Selecciona a qué categoría pertenecen:'
                    : '¡Todo listo! No queda ningún movimiento pendiente por clasificar.'}
                </p>
              </div>
              {porRevisar.length === 0 && (
                <span className="badge badge-exito">Completo</span>
              )}
            </div>

            {porRevisar.length === 0 ? (
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: 'var(--color-exito-fondo)',
                  borderRadius: 'var(--radio-md)',
                  fontSize: '0.95rem',
                  color: 'var(--color-exito-texto)',
                }}
              >
                Todos los movimientos están categorizados y listos para guardar.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {porRevisar.map((mov) => (
                  <div
                    key={mov.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.75rem 1rem',
                      backgroundColor: 'var(--color-alerta-fondo)',
                      border: '1px solid var(--color-alerta-borde)',
                      borderRadius: 'var(--radio-md)',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                    }}
                  >
                    <div style={{ flex: '1 1 280px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="id-tag">{mov.id}</span>
                        <span style={{ fontSize: '0.85rem', color: 'var(--color-texto-mutado)' }}>
                          {mov.fecha}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '1rem', marginTop: '0.2rem' }}>
                        {mov.descripcion}
                      </div>
                      <div
                        style={{
                          fontSize: '0.95rem',
                          fontWeight: 700,
                          color: mov.tipo === 'INGRESO' ? 'var(--cat-ahorro)' : 'inherit',
                          marginTop: '0.15rem',
                          fontFamily: 'var(--fuente-cursiva)',
                        }}
                      >
                        {mov.tipo === 'INGRESO' ? '+' : '-'} {formatearMoneda(mov.monto)}
                      </div>
                    </div>

                    <div style={{ minWidth: '220px' }}>
                      <label htmlFor={`cat-${mov.id}`} className="sr-only">
                        Asignar categoría a {mov.id}
                      </label>
                      <select
                        id={`cat-${mov.id}`}
                        className="campo-select"
                        value={obtenerValorSelect(mov)}
                        onChange={(e) => handleAsignarCategoria(mov.id, e.target.value)}
                        style={{
                          fontWeight: 600,
                          borderColor: 'var(--color-alerta-borde)',
                          backgroundColor: '#ffffff',
                          padding: '0.45rem 0.65rem',
                        }}
                      >
                        <option value="PENDIENTE">-- Seleccionar categoría --</option>
                        <option value="INGRESO">Ingreso (Salario, honorarios, abonos)</option>
                        <option value="ESENCIALES:VIVIENDA">Esenciales: Vivienda (Arriendo, hipoteca)</option>
                        <option value="ESENCIALES:MERCADO">Esenciales: Mercado (Alimentos básicos)</option>
                        <option value="ESENCIALES:SERVICIOS">Esenciales: Servicios públicos e internet</option>
                        <option value="ESENCIALES:TRANSPORTE">Esenciales: Transporte y combustible</option>
                        <option value="ESENCIALES:SALUD">Esenciales: Salud y medicamentos</option>
                        <option value="ESENCIALES:DEUDAS">Esenciales: Cuotas de deudas</option>
                        <option value="AHORRO_INVERSION:COLCHON">Ahorro: Colchón de tranquilidad</option>
                        <option value="AHORRO_INVERSION:METAS_INVERSION">Ahorro: Metas e inversión</option>
                        <option value="DISFRUTE">Disfrute y bienestar (Restaurantes, ocio)</option>
                        <option value="IMPREVISTOS">Imprevistos (Reparaciones urgentes)</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* GRUPO 2: «LISTOS» (plegado por defecto) */}
          <details
            style={{
              marginBottom: '2rem',
              backgroundColor: 'var(--color-superficie)',
              border: '1px solid var(--color-borde)',
              borderRadius: 'var(--radio-md)',
              overflow: 'hidden',
            }}
          >
            <summary
              style={{
                padding: '1rem 1.25rem',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '1.05rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'var(--color-fondo)',
              }}
            >
              <span>
                ✓ Listos ({listos.length} movimientos clasificados)
              </span>
              <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-texto-mutado)' }}>
                Clic para desplegar y revisar
              </span>
            </summary>

            <div style={{ padding: '1rem 1.25rem' }}>
              <div className="tabla-contenedor">
                <table className="tabla-accesible" aria-label="Movimientos ya clasificados">
                  <thead>
                    <tr>
                      <th scope="col" style={{ width: '85px' }}>
                        ID
                      </th>
                      <th scope="col" style={{ width: '100px' }}>
                        Fecha
                      </th>
                      <th scope="col">Descripción</th>
                      <th scope="col" style={{ width: '130px', textAlign: 'right' }}>
                        Monto ($)
                      </th>
                      <th scope="col" style={{ minWidth: '200px' }}>
                        Categoría asignada
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {listos.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <span className="id-tag">{m.id}</span>
                        </td>
                        <td style={{ fontSize: '0.85rem' }}>{m.fecha}</td>
                        <td style={{ fontWeight: 500 }}>{m.descripcion}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: m.tipo === 'INGRESO' ? 'var(--cat-ahorro)' : 'inherit', fontFamily: 'var(--fuente-cursiva)', fontSize: '1.15rem' }}>
                          {m.tipo === 'INGRESO' ? '+' : '-'} {formatearMoneda(m.monto)}
                        </td>
                        <td>
                          <select
                            className="campo-select"
                            value={obtenerValorSelect(m)}
                            onChange={(e) => handleAsignarCategoria(m.id, e.target.value)}
                            style={{ fontSize: '0.85rem', padding: '0.3rem 0.5rem' }}
                            aria-label={`Cambiar categoría de ${m.id}`}
                          >
                            <option value="INGRESO">Ingreso</option>
                            <option value="ESENCIALES:VIVIENDA">Esenciales: Vivienda</option>
                            <option value="ESENCIALES:MERCADO">Esenciales: Mercado</option>
                            <option value="ESENCIALES:SERVICIOS">Esenciales: Servicios</option>
                            <option value="ESENCIALES:TRANSPORTE">Esenciales: Transporte</option>
                            <option value="ESENCIALES:SALUD">Esenciales: Salud</option>
                            <option value="ESENCIALES:DEUDAS">Esenciales: Deudas</option>
                            <option value="AHORRO_INVERSION:COLCHON">Ahorro: Colchón</option>
                            <option value="AHORRO_INVERSION:METAS_INVERSION">Ahorro: Metas</option>
                            <option value="DISFRUTE">Disfrute</option>
                            <option value="IMPREVISTOS">Imprevistos</option>
                            <option value="PENDIENTE">-- Mover a por revisar --</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </details>

          {/* ACCIÓN PRINCIPAL: UN SOLO BOTÓN «GUARDAR MES» (REQUISITO 4) */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              padding: '1.25rem',
              backgroundColor: 'var(--color-superficie)',
              border: '1px solid var(--color-borde)',
              borderRadius: 'var(--radio-lg)',
              boxShadow: 'var(--sombra-md)',
              marginBottom: '1.5rem',
            }}
          >
            <div>
              <button
                type="button"
                className="btn btn-secundario btn-sm"
                onClick={handleReiniciar}
                disabled={guardando}
              >
                Limpiar y empezar de nuevo
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
              {!puedeGuardar && (
                <span style={{ fontSize: '0.85rem', color: '#b91c1c', fontWeight: 500 }}>
                  {porRevisar.length > 0
                    ? `Falta asignar categoría a ${porRevisar.length} movimiento(s)`
                    : 'Los controles deben cuadrar para poder guardar'}
                </span>
              )}

              <button
                type="button"
                className="btn btn-primario btn-lg"
                onClick={handleGuardarMes}
                disabled={!puedeGuardar || guardando}
                aria-disabled={!puedeGuardar || guardando}
                style={{ fontSize: '1.1rem', padding: '0.85rem 2rem' }}
              >
                {guardando ? 'Guardando mes...' : '✓ Guardar mes'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Leyenda legal obligatoria permanente */}
      <div
        style={{
          textAlign: 'center',
          padding: '1rem',
          backgroundColor: 'var(--color-superficie)',
          border: '1px solid var(--color-borde)',
          borderRadius: 'var(--radio-md)',
          fontSize: '0.88rem',
          color: 'var(--color-texto-mutado)',
        }}
      >
        <span aria-hidden="true" style={{ marginRight: '0.35rem' }}>
          ⚖️
        </span>
        <strong>Aviso permanente:</strong> Orientación general, no asesoría financiera. Las
        decisiones son tuyas.
      </div>
    </div>
  );
}
