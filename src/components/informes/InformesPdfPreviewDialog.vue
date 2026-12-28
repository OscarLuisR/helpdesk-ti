<!-- 🛡️ [INFORMES DE GESTIÓN - BLOQUE 3] Visor e Impresión PDF Institucional MPPT / IPOSTEL · DTIC -->
<template>
  <q-dialog
    :model-value="modelValue"
    maximized
    transition-show="fade"
    transition-hide="fade"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <div class="pdf-dialog-backdrop q-pa-sm q-pa-md-lg">
      <div class="pdf-sheet-wrapper">
        <!-- Barra superior no imprimible -->
        <div class="pdf-toolbar row items-center justify-between q-col-gutter-sm q-pa-md no-print">
          <div class="col-12 col-sm row items-center q-gutter-sm">
            <span class="soft-badge soft-badge--ok">
              <span class="soft-badge__dot" />
              Expediente Institucional Listo
            </span>
            <span class="text-body2 text-weight-bold text-ink">
              {{ tituloDocumento }} · {{ etiquetaMesLargo }}
            </span>
          </div>
          <div class="col-12 col-sm-auto row items-center q-gutter-sm">
            <q-btn
              unelevated
              no-caps
              color="primary"
              icon="print"
              label="Imprimir / Guardar PDF"
              @click="imprimirDocumentoPdf"
            />
            <q-btn
              outline
              unelevated
              no-caps
              color="secondary"
              icon="close"
              label="Cerrar"
              @click="$emit('update:modelValue', false)"
            />
          </div>
        </div>

        <!-- Hoja oficial imprimible -->
        <div ref="hojaPdfRef" class="pdf-printable-sheet q-pa-md q-pa-sm-xl">
          <!-- Cintillo Institucional MPPT / IPOSTEL -->
          <header class="pdf-cintillo">
            <div class="pdf-cintillo__izq">
              <div class="pdf-logo-badge">
                <span>MPPT</span>
                <strong>IPOSTEL</strong>
              </div>
              <div>
                <div class="pdf-cintillo__rep">
                  República Bolivariana de Venezuela · Ministerio del Poder Popular para el
                  Transporte
                </div>
                <div class="pdf-cintillo__ent">
                  Instituto Postal Telegráfico de Venezuela (IPOSTEL)
                </div>
                <div class="pdf-cintillo__dir">
                  Dirección de Tecnología de la Información y Comunicación (DTIC) · Centro Postal
                  Caracas
                </div>
              </div>
            </div>
            <div class="pdf-cintillo__der tabular-nums">
              <div class="pdf-doc-code">{{ codigoDocumento }}</div>
              <div>Período: {{ rangoMesCorto }}</div>
              <div>Zona horaria: {{ zonaHoraria }}</div>
              <div>Emitido: {{ fechaEmisionFormateada }}</div>
            </div>
          </header>

          <div class="pdf-title-divider">
            <div class="pdf-kicker">{{ kicker }}</div>
            <h2 class="pdf-main-title">{{ tituloExpediente }}</h2>
          </div>

          <!-- 1. Resumen Ejecutivo -->
          <section class="pdf-section pdf-avoid-break">
            <h3 class="pdf-section-title">1. Síntesis Ejecutiva Auditada</h3>
            <div class="pdf-narrative-box">
              <p v-for="(parrafo, idx) in parrafosNarrativa" :key="idx" class="pdf-narrative-p">
                {{ parrafo }}
              </p>
            </div>
          </section>

          <!-- 2. Indicadores Oficiales del Período -->
          <section class="pdf-section pdf-avoid-break">
            <h3 class="pdf-section-title">2. Indicadores Oficiales de Gestión y SLA</h3>
            <div class="pdf-kpi-grid tabular-nums">
              <div
                v-for="kpi in kpis"
                :key="`pdf-kpi-${kpi.titulo}`"
                class="pdf-kpi-box"
                :class="`pdf-kpi-box--${kpi.estado}`"
              >
                <div class="pdf-kpi-box__label">{{ kpi.titulo }}</div>
                <div class="pdf-kpi-box__val">{{ kpi.valor }}</div>
                <div class="pdf-kpi-box__sub">{{ kpi.subtitulo }}</div>
                <div v-if="kpi.pildora" class="pdf-kpi-box__pill">{{ kpi.pildora }}</div>
              </div>
            </div>
          </section>

          <!-- 3. Análisis Gráfico (PNG HD 2x capturados desde Chart.js) -->
          <section v-if="graficosValidos.length > 0" class="pdf-section">
            <h3 class="pdf-section-title">3. Análisis Gráfico del Período</h3>
            <div
              class="pdf-charts-grid"
              :class="{ 'pdf-charts-grid--single': graficosValidos.length === 1 }"
            >
              <figure
                v-for="(g, idx) in graficosValidos"
                :key="`pdf-chart-${idx}`"
                class="pdf-chart-card pdf-avoid-break"
              >
                <figcaption class="pdf-chart-card__head">
                  <div class="pdf-chart-card__title">{{ g.titulo }}</div>
                  <div class="pdf-chart-card__sub">{{ g.subtitulo }}</div>
                </figcaption>
                <img :src="g.imgSrc" :alt="g.titulo" class="pdf-chart-img" />
              </figure>
            </div>
          </section>

          <!-- 4. Tabla de Trazabilidad / Resumen por Rol -->
          <section class="pdf-section">
            <h3 class="pdf-section-title">
              {{ graficosValidos.length > 0 ? '4.' : '3.' }} {{ tituloTrazabilidad }}
            </h3>
            <div class="pdf-table-scroll">
              <table class="pdf-formal-table tabular-nums">
                <thead>
                  <tr>
                    <th style="width: 14%">Código</th>
                    <th style="width: 24%">Unidad / Responsable</th>
                    <th style="width: 34%">Incidencia y Trazabilidad</th>
                    <th style="width: 15%">Reloj / SLA</th>
                    <th style="width: 13%">Dictamen</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="fila in filasTrazabilidad.slice(0, 40)" :key="`pdf-row-${fila.key}`">
                    <td class="pdf-cell-code">{{ fila.codigo }}</td>
                    <td>
                      <div class="pdf-cell-bold">{{ fila.titulo }}</div>
                      <div v-if="fila.subtitulo" class="pdf-cell-muted">{{ fila.subtitulo }}</div>
                    </td>
                    <td>{{ fila.descripcion }}</td>
                    <td>
                      <div class="pdf-cell-bold">{{ fila.metricaPrimariaValor }}</div>
                      <div v-if="fila.metricaSecundaria" class="pdf-cell-muted">
                        {{ fila.metricaSecundaria }}
                      </div>
                    </td>
                    <td>
                      <span class="pdf-status-tag" :class="`pdf-status-tag--${fila.semaforo}`">
                        {{ fila.etiquetaSemaforo }}
                      </span>
                    </td>
                  </tr>
                  <tr v-if="filasTrazabilidad.length === 0">
                    <td colspan="5" class="pdf-cell-empty">
                      Sin registros en el período seleccionado.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-if="filasTrazabilidad.length > 40" class="pdf-trunc-note">
              Mostrando los primeros 40 registros de {{ filasTrazabilidad.length }} auditados en el
              corte.
            </p>
          </section>

          <!-- 5. Anexo Técnico / Matriz Complementaria -->
          <section v-if="anexo && anexo.filas.length > 0" class="pdf-section pdf-avoid-break">
            <h3 class="pdf-section-title">
              {{ graficosValidos.length > 0 ? '5.' : '4.' }} {{ anexo.titulo }}
            </h3>
            <p v-if="anexo.subtitulo" class="pdf-annex-sub">{{ anexo.subtitulo }}</p>
            <div class="pdf-table-scroll">
              <table class="pdf-formal-table tabular-nums">
                <thead>
                  <tr>
                    <th v-for="(col, idx) in anexo.columnas" :key="`anx-col-${idx}`">{{ col }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(fila, rIdx) in anexo.filas" :key="`anx-row-${rIdx}`">
                    <td v-for="(celda, cIdx) in fila" :key="`anx-cell-${rIdx}-${cIdx}`">
                      {{ celda }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <!-- Bloque Oficial de 3 Firmas Dinámico -->
          <footer class="pdf-signatures pdf-avoid-break">
            <div v-for="(firma, idx) in firmasDinamicas" :key="`firma-${idx}`" class="pdf-sign-col">
              <div class="pdf-sign-space" />
              <div class="pdf-sign-line">
                <div class="pdf-sign-name">{{ firma.nombre }}</div>
                <div class="pdf-sign-role">{{ firma.cargo }}</div>
                <div class="pdf-sign-label">{{ firma.etiqueta }}</div>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type {
  PdfAnexoTabla,
  PdfFilaTrazabilidad,
  PdfGraficoItem,
  PdfKpiItem,
} from './informesTypes';

interface Props {
  modelValue: boolean;
  tituloDocumento: string;
  etiquetaMesLargo: string;
  rangoMesCorto: string;
  codigoDocumento: string;
  zonaHoraria: string;
  generadoEn: string;
  alcanceSesion: string;
  responsableNombre: string;
  rolSesion: string;
  kicker: string;
  tituloExpediente: string;
  parrafosNarrativa: string[];
  kpis: PdfKpiItem[];
  graficos: PdfGraficoItem[];
  tituloTrazabilidad: string;
  filasTrazabilidad: PdfFilaTrazabilidad[];
  anexo?: PdfAnexoTabla | null;
}

const props = withDefaults(defineProps<Props>(), {
  anexo: null,
});

defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

const hojaPdfRef = ref<HTMLElement | null>(null);

const graficosValidos = computed(() =>
  props.graficos.filter((g) => Boolean(g.imgSrc && g.imgSrc.startsWith('data:image/'))),
);

const fechaEmisionFormateada = computed(() => {
  const fecha = props.generadoEn ? new Date(props.generadoEn) : new Date();
  if (!Number.isFinite(fecha.getTime())) return props.generadoEn;
  const dd = String(fecha.getDate()).padStart(2, '0');
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const yyyy = fecha.getFullYear();
  const hh = String(fecha.getHours()).padStart(2, '0');
  const min = String(fecha.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
});

const firmasDinamicas = computed(() => {
  const rol = props.rolSesion.toUpperCase();
  const nombre = props.responsableNombre || 'Responsable TI';

  if (rol === 'TECNICO') {
    return [
      { nombre, cargo: props.alcanceSesion, etiqueta: 'Elaborado por · Especialista TI' },
      {
        nombre: 'Sub-Gerente de Área TI',
        cargo: 'Supervisión Técnica y SLA',
        etiqueta: 'Revisado y Validado por',
      },
      {
        nombre: 'Dirección General TIC',
        cargo: 'DTIC · IPOSTEL',
        etiqueta: 'Aprobado por',
      },
    ];
  }

  if (rol === 'MESA_TECNICA') {
    return [
      { nombre, cargo: 'Coordinación Nivel 1 · TI-MT', etiqueta: 'Elaborado por · Mesa Técnica' },
      {
        nombre: 'Supervisión de Operaciones TI',
        cargo: 'Control de Triaje y Gobernanza',
        etiqueta: 'Revisado y Validado por',
      },
      {
        nombre: 'Dirección General TIC',
        cargo: 'DTIC · IPOSTEL',
        etiqueta: 'Aprobado por',
      },
    ];
  }

  if (rol === 'GERENTE_AREA') {
    return [
      { nombre, cargo: props.alcanceSesion, etiqueta: 'Elaborado por · Sub-Gerencia TI' },
      {
        nombre: 'Control de Gestión DTIC',
        cargo: 'Auditoría de Niveles de Servicio',
        etiqueta: 'Revisado por',
      },
      {
        nombre: 'Dirección General TIC',
        cargo: 'DTIC · IPOSTEL',
        etiqueta: 'Aprobado por',
      },
    ];
  }

  return [
    { nombre, cargo: 'Dirección TIC · Consolidado 360°', etiqueta: 'Elaborado por' },
    {
      nombre: 'Sub-Gerencias Operativas TI',
      cargo: 'TI-MT · TI-SOP · TI-RED',
      etiqueta: 'Validado por',
    },
    {
      nombre: 'Dirección General TIC / Presidencia',
      cargo: 'IPOSTEL · Centro Postal Caracas',
      etiqueta: 'Conformidad Institucional',
    },
  ];
});

const ESTILOS_IMPRESION_AISLADA = `
  @page { size: letter portrait; margin: 12mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; padding: 0; font-family: 'Inter', system-ui, -apple-system, sans-serif; color: #0F172A; background: #FFFFFF; font-size: 11px; line-height: 1.45; }
  .tabular-nums { font-variant-numeric: tabular-nums; }
  .pdf-printable-sheet { padding: 0 !important; background: #FFFFFF; }
  .pdf-cintillo { display: flex; justify-content: space-between; align-items: center; gap: 12px; border: 1.5px solid #0F766E; border-radius: 8px; padding: 10px 14px; background: #F8FAFC; margin-bottom: 14px; }
  .pdf-cintillo__izq { display: flex; align-items: center; gap: 12px; }
  .pdf-logo-badge { width: 46px; height: 46px; border-radius: 8px; background: #0F766E; color: #FFFFFF; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 9px; line-height: 1.15; flex-shrink: 0; }
  .pdf-logo-badge strong { font-size: 10px; }
  .pdf-cintillo__rep { font-size: 8.5px; text-transform: uppercase; font-weight: 700; color: #64748B; letter-spacing: 0.03em; }
  .pdf-cintillo__ent { font-size: 11.5px; font-weight: 700; color: #0F172A; }
  .pdf-cintillo__dir { font-size: 9.5px; font-weight: 700; color: #0F766E; }
  .pdf-cintillo__der { text-align: right; font-size: 9px; color: #475569; line-height: 1.45; }
  .pdf-doc-code { font-weight: 700; color: #0F172A; font-size: 10px; }
  .pdf-title-divider { border-bottom: 2px solid #0F766E; padding-bottom: 6px; margin-bottom: 12px; }
  .pdf-kicker { font-size: 8.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #0F766E; }
  .pdf-main-title { margin: 2px 0 0; font-size: 15px; font-weight: 700; color: #0F172A; }
  .pdf-section { margin-bottom: 14px; }
  .pdf-avoid-break { break-inside: avoid; page-break-inside: avoid; }
  .pdf-section-title { margin: 0 0 6px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #0F172A; }
  .pdf-narrative-box { background: #F8FAFC; border: 1px solid #E2E8F0; border-left: 3px solid #0F766E; border-radius: 6px; padding: 9px 12px; color: #334155; }
  .pdf-narrative-p { margin: 0 0 4px; font-size: 10.5px; }
  .pdf-narrative-p:last-child { margin-bottom: 0; }
  .pdf-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .pdf-kpi-box { border: 1px solid #E2E8F0; border-top-width: 2.5px; border-radius: 7px; padding: 8px 10px; background: #FFFFFF; }
  .pdf-kpi-box--neutral { border-top-color: #94A3B8; }
  .pdf-kpi-box--ok { border-top-color: #10B981; }
  .pdf-kpi-box--warn { border-top-color: #F59E0B; }
  .pdf-kpi-box--bad { border-top-color: #F43F5E; }
  .pdf-kpi-box__label { font-size: 8px; font-weight: 700; text-transform: uppercase; color: #64748B; letter-spacing: 0.04em; }
  .pdf-kpi-box__val { font-size: 14px; font-weight: 700; color: #0F172A; margin: 2px 0; }
  .pdf-kpi-box__sub { font-size: 8.5px; color: #64748B; }
  .pdf-kpi-box__pill { display: inline-block; margin-top: 4px; font-size: 8px; font-weight: 700; padding: 1px 6px; border-radius: 999px; background: #F1F5F9; color: #334155; }
  .pdf-charts-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .pdf-charts-grid--single { grid-template-columns: 1fr; }
  .pdf-chart-card { margin: 0; border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px; background: #FFFFFF; }
  .pdf-chart-card__head { margin-bottom: 6px; }
  .pdf-chart-card__title { font-size: 10.5px; font-weight: 700; color: #0F172A; }
  .pdf-chart-card__sub { font-size: 8.5px; color: #64748B; }
  .pdf-chart-img { display: block; width: 100%; max-height: 205px; object-fit: contain; }
  .pdf-formal-table { width: 100%; border-collapse: collapse; font-size: 9px; }
  .pdf-formal-table thead { display: table-header-group; }
  .pdf-formal-table tr { break-inside: avoid; page-break-inside: avoid; }
  .pdf-formal-table th, .pdf-formal-table td { border: 1px solid #CBD5E1; padding: 5px 7px; text-align: left; vertical-align: top; }
  .pdf-formal-table th { background: #F1F5F9; color: #334155; font-size: 8px; text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700; }
  .pdf-cell-code { font-weight: 700; color: #0F766E; white-space: nowrap; }
  .pdf-cell-bold { font-weight: 700; color: #0F172A; }
  .pdf-cell-muted { color: #64748B; font-size: 8px; }
  .pdf-cell-empty { text-align: center; color: #64748B; padding: 10px; }
  .pdf-status-tag { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 8px; font-weight: 700; white-space: nowrap; }
  .pdf-status-tag--ok { background: #DCFCE7; color: #166534; }
  .pdf-status-tag--warn { background: #FEF3C7; color: #92400E; }
  .pdf-status-tag--bad { background: #FFE4E6; color: #BE123C; }
  .pdf-status-tag--info { background: #E0F2FE; color: #0369A1; }
  .pdf-trunc-note, .pdf-annex-sub { font-size: 8.5px; color: #64748B; margin: 4px 0 6px; }
  .pdf-signatures { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin-top: 22px; text-align: center; }
  .pdf-sign-space { height: 42px; }
  .pdf-sign-line { border-top: 1px solid #334155; padding-top: 5px; }
  .pdf-sign-name { font-size: 9.5px; font-weight: 700; color: #0F172A; }
  .pdf-sign-role { font-size: 8.5px; color: #475569; }
  .pdf-sign-label { font-size: 8px; color: #64748B; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.04em; }
`;

function imprimirDocumentoPdf(): void {
  const nodoOrigen = hojaPdfRef.value;
  if (!nodoOrigen) {
    window.print();
    return;
  }

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  const estilo = doc.createElement('style');
  estilo.textContent = ESTILOS_IMPRESION_AISLADA;
  doc.head.appendChild(estilo);

  const titulo = doc.createElement('title');
  titulo.textContent = `${props.codigoDocumento} - ${props.tituloDocumento}`;
  doc.head.appendChild(titulo);

  const clon = nodoOrigen.cloneNode(true);
  doc.body.appendChild(clon);

  const limpiar = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 300);
  };

  win.onafterprint = limpiar;
  window.setTimeout(() => {
    win.focus();
    win.print();
    limpiar();
  }, 180);
}
</script>

<style scoped lang="scss">
.pdf-dialog-backdrop {
  background: var(--shell-outer-bg);
  min-height: 100%;
  overflow-y: auto;
}

.pdf-sheet-wrapper {
  max-width: 980px;
  margin: 0 auto;
  background: #ffffff;
  color: #0f172a;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.pdf-toolbar {
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-subtle);
}

.pdf-printable-sheet {
  background: #ffffff;
  color: #0f172a;
}

.pdf-cintillo {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  border: 1.5px solid #0f766e;
  border-radius: 8px;
  padding: 12px 16px;
  background: #f8fafc;
  margin-bottom: 16px;

  &__izq {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1 1 360px;
  }

  &__rep {
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: #64748b;
  }

  &__ent {
    font-size: 0.9rem;
    font-weight: 700;
    color: #0f172a;
  }

  &__dir {
    font-size: 0.76rem;
    font-weight: 700;
    color: #0f766e;
  }

  &__der {
    text-align: right;
    font-size: 0.74rem;
    color: #475569;
    line-height: 1.5;
  }
}

.pdf-logo-badge {
  width: 50px;
  height: 50px;
  border-radius: 8px;
  background: #0f766e;
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 0.66rem;
  line-height: 1.15;
  flex-shrink: 0;
}

.pdf-doc-code {
  font-weight: 700;
  color: #0f172a;
  font-size: 0.8rem;
}

.pdf-title-divider {
  border-bottom: 2px solid #0f766e;
  padding-bottom: 8px;
  margin-bottom: 16px;
}

.pdf-kicker {
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #0f766e;
}

.pdf-main-title {
  margin: 2px 0 0;
  font-size: 1.18rem;
  font-weight: 700;
  color: #0f172a;
}

.pdf-section {
  margin-bottom: 18px;
}

.pdf-avoid-break {
  break-inside: avoid;
  page-break-inside: avoid;
}

.pdf-section-title {
  margin: 0 0 8px;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #0f172a;
}

.pdf-narrative-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-left: 3px solid #0f766e;
  border-radius: 6px;
  padding: 10px 14px;
  color: #334155;
  font-size: 0.84rem;
  line-height: 1.55;
}

.pdf-narrative-p {
  margin: 0 0 6px;

  &:last-child {
    margin-bottom: 0;
  }
}

.pdf-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.pdf-kpi-box {
  border: 1px solid #e2e8f0;
  border-top-width: 3px;
  border-radius: 8px;
  padding: 10px 12px;
  background: #ffffff;

  &--neutral {
    border-top-color: #94a3b8;
  }
  &--ok {
    border-top-color: #10b981;
  }
  &--warn {
    border-top-color: #f59e0b;
  }
  &--bad {
    border-top-color: #f43f5e;
  }

  &__label {
    font-size: 0.64rem;
    font-weight: 700;
    text-transform: uppercase;
    color: #64748b;
    letter-spacing: 0.04em;
  }

  &__val {
    font-size: 1.15rem;
    font-weight: 700;
    color: #0f172a;
    margin: 3px 0;
  }

  &__sub {
    font-size: 0.72rem;
    color: #64748b;
  }

  &__pill {
    display: inline-block;
    margin-top: 5px;
    font-size: 0.66rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
    background: #f1f5f9;
    color: #334155;
  }
}

.pdf-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  &--single {
    grid-template-columns: 1fr;
  }
}

.pdf-chart-card {
  margin: 0;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
  background: #ffffff;

  &__head {
    margin-bottom: 8px;
  }

  &__title {
    font-size: 0.85rem;
    font-weight: 700;
    color: #0f172a;
  }

  &__sub {
    font-size: 0.72rem;
    color: #64748b;
  }
}

.pdf-chart-img {
  display: block;
  width: 100%;
  max-height: 230px;
  object-fit: contain;
}

.pdf-table-scroll {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.pdf-formal-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;

  th,
  td {
    border: 1px solid #cbd5e1;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }

  th {
    background: #f1f5f9;
    color: #334155;
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-weight: 700;
  }
}

.pdf-cell-code {
  font-weight: 700;
  color: #0f766e;
  white-space: nowrap;
}

.pdf-cell-bold {
  font-weight: 700;
  color: #0f172a;
}

.pdf-cell-muted {
  color: #64748b;
  font-size: 0.7rem;
}

.pdf-cell-empty {
  text-align: center;
  color: #64748b;
  padding: 12px;
}

.pdf-status-tag {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 0.68rem;
  font-weight: 700;
  white-space: nowrap;

  &--ok {
    background: #dcfce7;
    color: #166534;
  }
  &--warn {
    background: #fef3c7;
    color: #92400e;
  }
  &--bad {
    background: #ffe4e6;
    color: #be123c;
  }
  &--info {
    background: #e0f2fe;
    color: #0369a1;
  }
}

.pdf-trunc-note,
.pdf-annex-sub {
  font-size: 0.72rem;
  color: #64748b;
  margin: 5px 0 8px;
}

.pdf-signatures {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  margin-top: 28px;
  text-align: center;
}

.pdf-sign-space {
  height: 44px;
}

.pdf-sign-line {
  border-top: 1px solid #334155;
  padding-top: 6px;
}

.pdf-sign-name {
  font-size: 0.8rem;
  font-weight: 700;
  color: #0f172a;
}

.pdf-sign-role {
  font-size: 0.72rem;
  color: #475569;
}

.pdf-sign-label {
  font-size: 0.66rem;
  color: #64748b;
  margin-top: 2px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

@media (max-width: 767px) {
  .pdf-kpi-grid,
  .pdf-charts-grid,
  .pdf-signatures {
    grid-template-columns: 1fr;
  }

  .pdf-cintillo__der {
    text-align: left;
  }
}

@media print {
  .pdf-table-scroll {
    overflow: visible;
  }
}
</style>
