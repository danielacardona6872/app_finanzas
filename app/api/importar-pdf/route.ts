/**
 * Endpoint de API: POST /api/importar-pdf
 * Extrae texto de un PDF de extracto bancario (no escaneado) y aplica reglas
 * fijas para identificar movimientos (ID; fecha; descripción; valor con signo)
 * y los totales del resumen (cantidad, ingresos, gastos).
 * El PDF no se almacena; solo se lee en memoria para la extracción.
 */

import { NextResponse } from 'next/server';

// Implementación de pdf-parse evitando el modo debug automático de su index.js
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

/**
 * Parsea un monto con signo: "+3800000" -> { monto: 3800000, tipo: 'INGRESO' },
 * "-1250000" -> { monto: 1250000, tipo: 'GASTO' }
 */
function parsearMontoConSigno(valorStr: string): {
  monto: number;
  tipo: 'INGRESO' | 'GASTO';
} | null {
  const limpia = valorStr.trim();
  if (!limpia) return null;

  let tipo: 'INGRESO' | 'GASTO' = 'GASTO';
  let numerica = limpia;

  if (limpia.startsWith('+')) {
    tipo = 'INGRESO';
    numerica = limpia.slice(1);
  } else if (limpia.startsWith('-')) {
    tipo = 'GASTO';
    numerica = limpia.slice(1);
  }

  // Eliminar moneda, puntos de miles, espacios
  let numLimpio = numerica.replace(/[$€\s]/g, '').replace(/\./g, '');

  const monto = Math.abs(parseFloat(numLimpio));
  if (isNaN(monto) || monto <= 0) return null;

  return { monto, tipo };
}

/**
 * Extrae un número después de alguna de las etiquetas clave probadas.
 */
function extraerNumeroDetrasDe(
  texto: string,
  etiquetas: string[]
): number | null {
  for (const etiqueta of etiquetas) {
    const regex = new RegExp(
      etiqueta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:?\\s*[$€]?\\s*([+-]?[\\d.,]+)',
      'i'
    );
    const match = texto.match(regex);
    if (match) {
      const numStr = match[1].replace(/\./g, '').replace(/,/g, '');
      const num = Math.abs(parseFloat(numStr));
      if (!isNaN(num)) return num;
    }
  }
  return null;
}

/**
 * Extrae el texto de un buffer PDF usando la librería pdf-parse.
 */
async function extraerTextoPDF(buffer: Buffer): Promise<string> {
  const data = await pdfParse(buffer);
  return data.text || '';
}

/**
 * Aplica reglas fijas sobre el texto extraído del PDF para identificar
 * movimientos y totales del resumen.
 */
function extraerMovimientosYTotales(texto: string): {
  textoExtraido: string;
  movimientos: Array<{
    id: string;
    fecha: string;
    descripcion: string;
    monto: number;
    tipo: 'INGRESO' | 'GASTO';
  }>;
  totales: {
    cantidadMovimientos: number;
    totalIngresos: number;
    totalGastos: number;
  };
  errores: string[];
} {
  const errores: string[] = [];
  const movimientos: Array<{
    id: string;
    fecha: string;
    descripcion: string;
    monto: number;
    tipo: 'INGRESO' | 'GASTO';
  }> = [];

  const lineas = texto.split(/\r?\n/);

  // Patrón de movimiento: ID; fecha; descripción; valor
  // Ej: EX-001; 2026-10-01; Pago quincena nómina principal; +3800000
  const patronMovimiento =
    /^([A-Za-z0-9_-]+)\s*;\s*(\d{4}-\d{2}-\d{2})\s*;\s*(.+?)\s*;\s*([+-]?[\d.,]+)$/;

  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i].trim();
    if (!linea) continue;

    const match = linea.match(patronMovimiento);
    if (match) {
      const [, id, fecha, descripcion, valorRaw] = match;
      const montoParsed = parsearMontoConSigno(valorRaw);
      if (!montoParsed) {
        errores.push(`Línea ${i + 1}: valor inválido "${valorRaw}"`);
        continue;
      }

      movimientos.push({
        id,
        fecha,
        descripcion: descripcion.trim(),
        monto: montoParsed.monto,
        tipo: montoParsed.tipo,
      });
    }
  }

  // Extraer totales del resumen con reglas fijas
  const cantidadDeclarada = extraerNumeroDetrasDe(texto, [
    'cantidad de movimientos',
    'cantidad movimientos',
    'total movimientos',
    'número de movimientos',
    'numero de movimientos',
    'cantidad',
  ]);
  const totalIngresos = extraerNumeroDetrasDe(texto, [
    'total ingresos',
    'total de ingresos',
    'ingresos totales',
    'total abonos',
    'ingresos',
  ]);
  const totalGastos = extraerNumeroDetrasDe(texto, [
    'total gastos',
    'total de gastos',
    'gastos totales',
    'total débitos',
    'total debitos',
    'gastos',
  ]);

  return {
    textoExtraido: texto,
    movimientos,
    totales: {
      cantidadMovimientos: cantidadDeclarada ?? movimientos.length,
      totalIngresos: totalIngresos ?? 0,
      totalGastos: totalGastos ?? 0,
    },
    errores,
  };
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const file = formData.get('pdf') as File | null;

    if (!file) {
      return NextResponse.json(
        { exito: false, mensaje: 'No se proporcionó ningún archivo PDF.' },
        { status: 400 }
      );
    }

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { exito: false, mensaje: 'El archivo debe ser un PDF.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Extraer texto del PDF (en memoria, no se almacena)
    const textoPDF = await extraerTextoPDF(buffer);

    if (!textoPDF || textoPDF.trim().length === 0) {
      return NextResponse.json(
        { exito: false, mensaje: 'No se pudo extraer texto del PDF. Asegúrate de que no sea un PDF escaneado.' },
        { status: 400 }
      );
    }

    // Aplicar reglas fijas para extraer movimientos y totales
    const resultado = extraerMovimientosYTotales(textoPDF);

    if (resultado.movimientos.length === 0) {
      return NextResponse.json(
        {
          exito: false,
          mensaje:
            'No se encontraron movimientos con formato válido (ID; fecha; descripción; valor) en el PDF.',
          textoExtraido: resultado.textoExtraido,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        exito: true,
        mensaje: `Se extrajeron ${resultado.movimientos.length} movimiento(s) del PDF.`,
        textoExtraido: resultado.textoExtraido,
        movimientos: resultado.movimientos,
        totales: resultado.totales,
        errores: resultado.errores,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        exito: false,
        mensaje: 'Error interno al procesar el PDF.',
        detalle: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
