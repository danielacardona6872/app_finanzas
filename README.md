# Finanzas Claras

Aplicación web de control de finanzas personales, diagnóstico 50/30/20 y resiliencia financiera, diseñada con arquitectura limpia, accesible (WCAG AA) y con estricta protección de la privacidad.

## Características principales

- **Mi mes (Tablero Financiero):** Monitoreo del balance entre ingresos, gastos y saldo libre, evaluación de la regla 50/30/20 y medidor de cobertura del colchón de tranquilidad.
- **Importación asistida por PDF:** Extracción en memoria de movimientos y cifras de control mediante `pdf-parse`, clasificación determinista por reglas fijas y verificación de integridad estricta (4 controles).
- **Grupos intuitivos de revisión:** Separación en «Por revisar» (pendientes de categorización) y «Listos» (clasificados, plegados por defecto), con validación en una sola línea antes de guardar.
- **Compartir mi mes:** Generación de fichas informativas, textos alternativos y lectura con síntesis de voz del navegador.
- **Privacidad desde el diseño:**
  - Enmascaramiento automático de secuencias de 6 o más dígitos con `***`.
  - Los extractos en PDF se procesan exclusivamente en memoria y **nunca** se almacenan.
  - Opera en modo local / demostración con datos en memoria (sin base de datos requerida para el despliegue inicial).

## Tecnologías

- **Framework:** Next.js 14 (App Router)
- **Lenguaje:** TypeScript
- **Procesamiento de PDFs:** `pdf-parse`
- **Estilos:** CSS nativo accesible con variables de diseño

## Ejecución local

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/danielacardona6872/app_finanzas.git
   cd app_finanzas
   ```

2. Instalar dependencias:
   ```bash
   npm install
   ```

3. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```

4. Abrir en el navegador: [http://localhost:3000](http://localhost:3000)

## Despliegue en Vercel

Esta versión opera en modo demostración en memoria sin requerir base de datos ni variables de entorno:

1. Importar el repositorio desde GitHub en [Vercel](https://vercel.com).
2. Seleccionar el framework predeterminado (**Next.js**).
3. Hacer clic en **Deploy** (no se requieren variables de entorno adicionales).

---

⚖️ **Aviso permanente:** Orientación general, no asesoría financiera. Las decisiones son tuyas.
