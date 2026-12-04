/**
 * Genera el archivo Extracto_Simulado_Octubre_2026.pdf garantizando compatibilidad
 * total con la librería pdf-parse.
 */

import { PDFDocument, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

const MOVIMIENTOS = [
  'EX-001; 2026-10-01; Pago quincena nómina principal; +3800000',
  'EX-002; 2026-10-03; Arriendo mensual vivienda; -1250000',
  'EX-003; 2026-10-05; Supermercado víveres quincena; -480000',
  'EX-004; 2026-10-08; Acueducto agua y energía luz; -210000',
  'EX-005; 2026-10-10; Aporte fondo de emergencia colchón; -400000',
  'EX-006; 2026-10-12; Recarga tarjeta metro y bus; -110000',
  'EX-007; 2026-10-15; Restaurante cena fin de semana; -160000',
  'EX-008; 2026-10-18; Consignación recibida apoyo familiar; +250000',
];

const RESUMEN = [
  'Resumen extracto octubre 2026:',
  'Cantidad de movimientos: 8',
  'Total ingresos: 4050000',
  'Total gastos: 2610000',
];

async function generar() {
  const baseBytes = fs.readFileSync('node_modules/pdf-parse/test/data/04-valid.pdf');
  const doc = await PDFDocument.load(baseBytes);

  // Vaciar páginas anteriores
  while (doc.getPageCount() > 0) {
    doc.removePage(0);
  }

  const page = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 730;

  // Cabecera
  page.drawText('BANCO SIMULADO S.A.', { x: 50, y, size: 14, font: fontBold });
  y -= 20;
  page.drawText('Extracto de cuenta - Octubre 2026', { x: 50, y, size: 12, font });
  y -= 16;
  page.drawText('Titular: Usuario Demo', { x: 50, y, size: 10, font });
  y -= 14;
  page.drawText('Numero de cuenta: ************1234', { x: 50, y, size: 10, font });
  y -= 24;

  // Título movimientos
  page.drawText('Movimientos del período:', { x: 50, y, size: 11, font: fontBold });
  y -= 18;

  // Lista de movimientos
  for (const mov of MOVIMIENTOS) {
    page.drawText(mov, { x: 50, y, size: 9, font });
    y -= 15;
  }

  y -= 15;
  // Resumen
  for (const res of RESUMEN) {
    page.drawText(res, { x: 50, y, size: 10, font: res.includes('Resumen') ? fontBold : font });
    y -= 16;
  }

  const bytes = await doc.save();
  const rutaDestino = 'D:\\Descargas\\Proyecto_App_Finanzas\\Extracto_Simulado_Octubre_2026.pdf';
  fs.writeFileSync(rutaDestino, bytes);
  console.log('PDF generado exitosamente en:', rutaDestino);

  // Probar lectura inmediata con pdf-parse
  const resultadoParse = await pdfParse(Buffer.from(bytes));
  console.log('\n=== LECTURA CON PDF-PARSE CONFIRMADA ===');
  console.log('Páginas leídas:', resultadoParse.numpages);
  console.log('Texto extraído:\n' + resultadoParse.text.trim());
}

generar().catch(console.error);
