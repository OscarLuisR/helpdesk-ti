# Especificación Full-Stack: Nuevo Módulo Independiente "Informes de Gestión" (`helpdesk-ti`)

Actúa como **Arquitecto Full-Stack Senior (Vue 3 + Quasar v2 + TypeScript + Node.js/Express + PostgreSQL)**. Implementa el nuevo módulo de **Informes de Gestión y Exportación PDF Institucional** para **HelpDesk TI de IPOSTEL (DTIC)** como una **opción y ruta totalmente independiente**, preservando intacto el módulo analítico actual (`ReportesSlaPage.vue`).

---

## 1. Candados Arquitectónicos Inquebrantables (Separación de Módulos)

1. **Preservar intacto el módulo actual (`src/pages/tickets/ReportesSlaPage.vue`):**
   - **PROHIBIDO** reemplazar, reestructurar, quitar secciones o cambiar el diseño/lógica de `ReportesSlaPage.vue`. Sus 4 bloques operativos (_Cumplimiento SLA y Gobernanza por Sub-Gerencia TI_, _Rendimiento por Técnico_, _Demoras por Motivo Tipificado de Pausa_ y _Top 10 Incidencias_) deben permanecer 100 % intactos.
   - **Único ajuste de nomenclatura permitido sobre el módulo actual:**
     - En `src/composables/useNavigation.ts`: cambiar la etiqueta del menú de `"Reportes y SLAs"` a **`"Métricas y SLAs"`** (icono `monitoring`), manteniendo su ruta y permisos RBAC actuales.
     - En `src/pages/tickets/ReportesSlaPage.vue`: cambiar **únicamente** el texto del encabezado `<h1>` de `"Reportes y Cumplimiento de SLAs"` a **`"Métricas y Cumplimiento de SLAs"`** (sin tocar nada más del archivo).
2. **Preservar intactos los endpoints actuales del Backend (`helpdesk-ti-backend`):**
   - **PROHIBIDO** alterar el contrato de respuesta o SQL de `GET /api/tickets/metricas`, `GET /api/tickets/reportes`, `fn_get_metricas_tickets_reales` ni `fn_get_reportes_sla_resumen`.
   - Toda la lógica del nuevo módulo debe vivir en un **endpoint dedicado independiente** (ej. `GET /api/tickets/informes-gestion`).
3. **Reglas del proyecto obligatorias:**
   - Respetar estrictamente `.agents/rules/fullstack.md` y `.agents/rules/ui-design-lock.md`.
   - **NO modificar ni eliminar** archivos dentro de `docs/referencia-reportes/`.

---

## 2. Fuentes de Referencia Locales (`docs/referencia-reportes/`)

Usa exclusivamente estos archivos locales del workspace como guía funcional, visual y de datos reales:

1. **Diseño Visual Aprobado (Layout Base):**
   - `docs/referencia-reportes/propuestas/modelo_3_timeline_audit.html` (_Timeline & Narrative Audit_): aplicar su estructura editorial/cronológica, narrativa automática y medidores de cumplimiento adaptados a **Quasar v2** y **Clean SaaS** (Abyssal Teal `#0F766E`, Emerald `#10B981`, Coral Pop `#F43F5E`, fuente `Inter`, números tabulares).
2. **Referencia Técnica de Exportación PDF con Gráficos PNG:**
   - `docs/referencia-reportes/prototipo_interactivo_de_reportes_y_slas_helpdesk_ti_ipostel.html`: usar su mecanismo de captura nítida de gráficos Chart.js (`devicePixelRatio: 2`, `animation: false`, `toBase64Image('image/png', 1.0)`), reglas `@media print` con `break-inside: avoid` y plantilla institucional oficial.
3. **Estructura Operativa Real a Reemplazar (Informes Manuales Word):**
   - `docs/referencia-reportes/informe de actividades noviembre 2026 Andelbert.docx`
   - `docs/referencia-reportes/informe de gestion freddy noviembre.docx`
   - `docs/referencia-reportes/noviembre RONALD.docx`
   - _Objetivo:_ Sustituir estos `.docx` manuales automatizando: **Oficina Postal / Departamento**, **folio**, **servicio**, **diagnóstico y solución ejecutada**, **tiempo neto / estado SLA**, **conformidad** y el **anexo automático de hallazgos de infraestructura / repuestos requeridos** (extraído de tickets `En Espera` por repuesto/proveedor o cerrados como `No Resuelto` con su `causa_raiz`).
4. **Contexto de Datos Reales en PostgreSQL (`db_helpdesk_ti`):**
   - `docs/referencia-reportes/reporte_data_qa.md` y `docs/referencia-reportes/reporte_generacion_dic_2026.md`: referencia de volumen real (350 tickets acumulados / 178 en diciembre 2026, sub-gerencias `TI-SOP`, `TI-RED`, `TI-MT`, pausas tipificadas y eventos de gobernanza). **Importante:** En producción la vista debe consumir **100 % datos reales desde PostgreSQL**, nunca datos quemados ni mockeados.

---

## 3. Especificación del Nuevo Módulo: "Informes de Gestión"

### 3.1 Navegación y Rutas (Frontend `helpdesk-ti`)

- **Nueva opción en menú (`src/composables/useNavigation.ts`):**
  - Etiqueta: **`Informes de Gestión`**
  - Icono: `description`
  - Ruta: `/informes-gestion`
  - Roles permitidos en menú y router guard (`src/router/routes.ts`): `TECNICO`, `MESA_TECNICA`, `GERENTE_AREA`, `DIRECTOR`, `ADMINISTRADOR` (bloquear `USUARIO`).
- **Archivos nuevos dedicados:**
  - Página: `src/pages/tickets/InformesGestionPage.vue`
  - Componentes dedicados en `src/components/informes/`:
    - Wrapper de gráficos Chart.js (`InformesChartCanvas.vue`) configurado con `devicePixelRatio: 2` y `animation: false` que exponga la captura PNG (`toBase64Image('image/png', 1.0)`).
    - Diálogo de Vista Previa e Impresión PDF Institucional (`InformesPdfPreviewDialog.vue`).
  - Reutilizar el selector de mes calendario existente (`SelectorMesCalendario.vue`) y soportar rango por mes o últimos 30/60 días.

### 3.2 Alcance RBAC y Seguridad Anti-IDOR (Backend `helpdesk-ti-backend`)

Crear endpoint dedicado `GET /api/tickets/informes-gestion` validado con `express-validator` (`fecha_desde`, `fecha_hasta`, filtros opcionales permitidos por rol), respetando zona horaria `America/Caracas` y **0 duraciones negativas**:

1. **`TECNICO`:**
   - Backend fuerza filtro estricto por sus tickets asignados (`tecnico_id = req.user.id`), ignorando cualquier intento de manipular IDs por query string (anti-IDOR).
   - Devuelve: KPIs personales, **desglose transparente del cálculo SLA** ($\text{Tiempo Neto} = \text{Tiempo Total} - \text{Pausas Justificadas}$, separando _En Meta_, _Pausados descontados_ y _Fuera de Meta_ con motivos de pausa), gráficos (distribución por estado + Top oficinas/departamentos atendidos), bitácora cronológica filtrable y anexo de hallazgos/repuestos.
2. **`MESA_TECNICA`:**
   - Alcance operativo Nivel 1 (`TI-MT`) y trazabilidad de recepción/derivación.
   - Devuelve: FCR (resolución en primer contacto), velocidad de triaje, gobernanza (suplencias, reaperturas, cancelados, cierres administrativos), gráficos (embudo de derivación + curva diaria de ingreso) y bandeja de control de calidad.
3. **`GERENTE_AREA`:**
   - Backend fuerza bloqueo estricto a su sub-gerencia (`sub_gerencia_id = req.user.sub_gerencia_id`, anti-IDOR).
   - Devuelve: volumen y SLA del área, comparativa/balanceo de carga de sus técnicos, motivos tipificados de pausa, matriz de desempeño por especialista y detalle consolidado de actividades del equipo.
4. **`DIRECTOR` y `ADMINISTRADOR`:**
   - Alcance global institucional (todas las sub-gerencias y sedes postales).
   - Devuelve: consolidado global, evolución mensual (volumen vs. % SLA), benchmarking entre `TI-MT`, `TI-SOP` y `TI-RED`, Top oficinas postales/departamentos con mayor incidencia, gobernanza y resumen ejecutivo por sub-gerencia.
5. **`USUARIO`:**
   - Responder `403 Forbidden`.

### 3.3 Exportación e Impresión PDF Institucional de Alta Calidad

El botón **"Vista Previa PDF Institucional"** dentro de `InformesGestionPage.vue` abrirá `InformesPdfPreviewDialog.vue` con botón **"Imprimir / Guardar como PDF"** (`window.print()` con `@media print` limpio) incluyendo:

1. **Cintillo institucional oficial:** MPPT / IPOSTEL · Dirección de Tecnología de la Información y Comunicación (DTIC) · Centro Postal Caracas.
2. **Resumen ejecutivo redactado automáticamente** con las cifras reales del rol y período consultado (sin edición manual).
3. **Cuadro de indicadores SLA** y métricas de gobernanza.
4. **Sección de Análisis Gráfico:** imágenes `<img>` PNG de alta resolución capturadas de los gráficos activos de Chart.js con `break-inside: avoid` para que nunca salgan en blanco ni cortados.
5. **Relación cronológica de actividades** (o resumen por sub-gerencia/equipo según perfil).
6. **Anexo automático de hallazgos técnicos y repuestos requeridos**.
7. **Bloque oficial de 3 firmas** adaptado al perfil que genera el informe (Elaborado por Especialista/Coordinador, Revisado por Sub-Gerente de Área TI, Aprobado por Director TIC).

---

## 4. Modo de Ejecución Obligatorio (2 Fases con Puerta de Aprobación)

- **FASE 1 — Solo Diagnóstico y Plan (NO crear ni modificar ningún archivo todavía):**
  1. Inspecciona `src/composables/useNavigation.ts`, `src/router/routes.ts`, el store/servicios de tickets en frontend, las rutas/controladores/servicios/SQL en `helpdesk-ti-backend`, y `docs/referencia-reportes/propuestas/modelo_3_timeline_audit.html`.
  2. Verifica si `chart.js` está instalado en `helpdesk-ti/package.json` (solo reportar si hará falta instalarlo con `pnpm add chart.js`).
  3. Presenta:
     - Lista exacta de archivos **nuevos a crear** (frontend y backend).
     - Lista exacta de archivos **existentes a modificar** (confirmando explícitamente que `ReportesSlaPage.vue` solo cambia su `<h1>` y que `/metricas` y `/reportes` no se alteran).
     - Contrato JSON exacto de `GET /api/tickets/informes-gestion` por rol y la consulta/función SQL propuesta.
  4. **Detente y espera mi aprobación explícita antes de ejecutar la Fase 2.**

- **FASE 2 — Implementación Controlada (Solo tras aprobación):**
  1. Implementar backend (SQL si aplica, servicio, validador, controlador, ruta) y frontend (menú, ruta, página nueva, componentes de gráficos y diálogo PDF).
  2. Verificar compilación TypeScript, ESLint y build en ambos repositorios (`helpdesk-ti` y `helpdesk-ti-backend`), y confirmar en `git status` que no se rompió ningún módulo previo.
