<!-- 🛡️ [UI ANALÍTICA KPI] Tarjeta KPI reutilizable con borde semáforo 2px y micro-gráfico sparkline SVG nativo -->
<template>
  <article
    class="kpi-sla-card"
    :class="[
      `kpi-sla-card--${estado}`,
      `kpi-sla-card--val-${estadoValorEfectivo}`,
      { 'kpi-sla-card--destacada': pildoraDestacada },
    ]"
  >
    <div class="kpi-sla-card__top min-w-0">
      <span class="kpi-sla-card__kicker" :title="titulo">{{ titulo }}</span>

      <div class="kpi-sla-card__val-row min-w-0">
        <strong
          class="kpi-sla-card__val tabular-nums"
          :class="{ 'kpi-sla-card__val--compact': valorCompacto }"
          :title="valor"
        >
          {{ valor }}
        </strong>
        <span v-if="valorSufijo" class="kpi-sla-card__val-sufijo">
          {{ valorSufijo }}
        </span>
      </div>

      <span v-if="subtitulo" class="kpi-sla-card__sub tabular-nums" :title="subtitulo">
        {{ subtitulo }}
      </span>
    </div>

    <!-- Variante con píldora destacada arriba de la curva (Gobernanza y Calidad) -->
    <template v-if="pildora && pildoraDestacada">
      <div class="kpi-sla-card__pill-block">
        <span class="kpi-sla-card__pill kpi-sla-card__pill--destacada tabular-nums" :title="pildora">
          {{ pildora }}
        </span>
      </div>
      <div class="kpi-sla-card__spark-full" aria-hidden="true">
        <svg
          class="kpi-sla-card__svg"
          :viewBox="`0 0 ${SVG_W} ${SVG_H}`"
          preserveAspectRatio="none"
          focusable="false"
        >
          <defs>
            <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="currentColor" stop-opacity="0.30" />
              <stop offset="100%" stop-color="currentColor" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          <path
            v-if="geometriaSparkline.areaPath"
            :d="geometriaSparkline.areaPath"
            :fill="`url(#${gradId})`"
          />
          <path
            :d="geometriaSparkline.linePath"
            fill="none"
            stroke="currentColor"
            :stroke-width="geometriaSparkline.esLineaBase ? 1.25 : 1.9"
            :stroke-opacity="geometriaSparkline.esLineaBase ? 0.35 : 0.96"
            stroke-linecap="round"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      </div>
    </template>

    <!-- Variante estándar: píldora opcional a la izquierda + sparkline alineado al pie -->
    <div
      v-else
      class="kpi-sla-card__footer"
      :class="{
        'kpi-sla-card__footer--solo-spark': !pildora,
        'kpi-sla-card__footer--ancho-completo': sparklineAnchoCompleto && !pildora,
      }"
    >
      <span v-if="pildora" class="kpi-sla-card__pill tabular-nums" :title="pildora">
        {{ pildora }}
      </span>

      <div
        class="kpi-sla-card__spark"
        :class="{
          'kpi-sla-card__spark--full': sparklineAnchoCompleto && !pildora,
          'kpi-sla-card__spark--compact': !sparklineAnchoCompleto && !pildora,
        }"
        aria-hidden="true"
      >
        <svg
          class="kpi-sla-card__svg"
          :viewBox="`0 0 ${SVG_W} ${SVG_H}`"
          preserveAspectRatio="none"
          focusable="false"
        >
          <defs>
            <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="currentColor" stop-opacity="0.30" />
              <stop offset="100%" stop-color="currentColor" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          <path
            v-if="geometriaSparkline.areaPath"
            :d="geometriaSparkline.areaPath"
            :fill="`url(#${gradId})`"
          />
          <path
            :d="geometriaSparkline.linePath"
            fill="none"
            stroke="currentColor"
            :stroke-width="geometriaSparkline.esLineaBase ? 1.25 : 1.9"
            :stroke-opacity="geometriaSparkline.esLineaBase ? 0.35 : 0.96"
            stroke-linecap="round"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>
  </article>
</template>

<script lang="ts">
export type EstadoSemaforoKpi = 'ok' | 'warn' | 'bad' | 'neutral';

export function evaluarSemaforoSla(pct: number, totalEvaluables: number): EstadoSemaforoKpi {
  if (totalEvaluables <= 0) return 'neutral';
  if (pct >= 90) return 'ok';
  if (pct >= 75) return 'warn';
  return 'bad';
}

export function evaluarSemaforoPausa(
  promedioPausaMin: number,
  promedioEfectivoMin: number,
  totalEvaluables: number,
): EstadoSemaforoKpi {
  if (totalEvaluables <= 0) return 'neutral';
  const total = promedioPausaMin + promedioEfectivoMin;
  if (total <= 0) return 'ok';
  const pesoPct = (promedioPausaMin / total) * 100;
  if (pesoPct <= 15) return 'ok';
  if (pesoPct <= 30) return 'warn';
  return 'bad';
}

export function evaluarSemaforoConformidad(
  pctConformidad: number,
  totalEvaluables: number,
  tieneCierresEvaluables = true,
): EstadoSemaforoKpi {
  if (totalEvaluables <= 0 || !tieneCierresEvaluables) return 'neutral';
  if (pctConformidad >= 90) return 'ok';
  if (pctConformidad >= 80) return 'warn';
  return 'bad';
}

export function evaluarSemaforoReapertura(
  tasaReaperturaPct: number,
  totalEvaluables: number,
): EstadoSemaforoKpi {
  if (totalEvaluables <= 0) return 'neutral';
  if (tasaReaperturaPct <= 5) return 'ok';
  if (tasaReaperturaPct <= 8) return 'warn';
  return 'bad';
}

export function evaluarSemaforoSuplencias(
  totalSuplencias: number,
  totalEvaluables: number,
): EstadoSemaforoKpi {
  if (totalEvaluables <= 0) return 'neutral';
  const pctSuplencias = (totalSuplencias / totalEvaluables) * 100;
  if (pctSuplencias < 2) return 'ok';
  if (pctSuplencias <= 5) return 'warn';
  return 'bad';
}

const SEVERIDAD_SEMAFORO: Record<EstadoSemaforoKpi, number> = {
  neutral: 0,
  ok: 1,
  warn: 2,
  bad: 3,
};

export function peorEstadoSemaforo(...estados: EstadoSemaforoKpi[]): EstadoSemaforoKpi {
  let peor: EstadoSemaforoKpi = 'neutral';
  for (const est of estados) {
    if (SEVERIDAD_SEMAFORO[est] > SEVERIDAD_SEMAFORO[peor]) {
      peor = est;
    }
  }
  return peor;
}
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

interface Props {
  titulo: string;
  valor: string;
  valorSufijo?: string;
  valorCompacto?: boolean;
  subtitulo?: string;
  estado?: EstadoSemaforoKpi;
  estadoValor?: EstadoSemaforoKpi;
  pildora?: string;
  pildoraDestacada?: boolean;
  serie?: Array<number | null>;
  sparklineTipo?: 'area' | 'step';
  sparklineAnchoCompleto?: boolean;
  dominioMin?: number;
  dominioMax?: number;
}

const props = withDefaults(defineProps<Props>(), {
  valorCompacto: false,
  estado: 'neutral',
  pildoraDestacada: false,
  serie: () => [],
  sparklineTipo: 'area',
  sparklineAnchoCompleto: false,
});

const SVG_W = 120;
const SVG_H = 38;
const PAD_X = 2;
const PAD_TOP = 5;
const PAD_BOTTOM = 33;

const gradId = `kpi-spark-grad-${useId()}`;

const estadoValorEfectivo = computed<EstadoSemaforoKpi>(
  () => props.estadoValor ?? props.estado,
);

interface GeometriaSparkline {
  linePath: string;
  areaPath: string;
  esLineaBase: boolean;
}

function fmt(n: number): string {
  return n.toFixed(1);
}

const geometriaSparkline = computed<GeometriaSparkline>(() => {
  const baselineY = SVG_H - 4;
  const lineaBasePlana: GeometriaSparkline = {
    linePath: `M ${PAD_X} ${baselineY} L ${SVG_W - PAD_X} ${baselineY}`,
    areaPath: '',
    esLineaBase: true,
  };

  const valores = props.serie.filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v),
  );

  if (valores.length === 0 || valores.every((v) => v <= 0)) {
    return lineaBasePlana;
  }

  const minRaw = Math.min(...valores);
  const maxRaw = Math.max(...valores);
  const spanRaw = maxRaw - minRaw;

  let minVal: number;
  let maxVal: number;

  if (props.dominioMin !== undefined || props.dominioMax !== undefined) {
    minVal = props.dominioMin !== undefined ? Math.min(props.dominioMin, minRaw) : minRaw;
    maxVal = props.dominioMax !== undefined ? Math.max(props.dominioMax, maxRaw) : maxRaw;
    if (maxVal - minVal < 0.001) {
      maxVal = minVal + 1;
    }
  } else if (spanRaw < 0.001) {
    // Todos los puntos reales del período tienen el mismo valor: línea horizontal proporcional y veraz
    minVal = 0;
    maxVal = maxRaw * 1.8 || 1;
  } else if (props.sparklineTipo === 'step') {
    minVal = Math.max(0, minRaw - spanRaw * 0.25);
    maxVal = maxRaw + spanRaw * 0.12;
  } else {
    // Auto-escala inteligente al rango real [min, max] con holgura vertical para mostrar la tendencia real
    const pad = spanRaw * 0.12;
    minVal = minRaw - pad;
    maxVal = maxRaw + pad;
  }

  const mapY = (v: number): number => {
    const ratio = (v - minVal) / (maxVal - minVal);
    const clamped = Math.max(0, Math.min(1, ratio));
    return PAD_BOTTOM - clamped * (PAD_BOTTOM - PAD_TOP);
  };

  // Un solo punto válido real: mostrar nivel horizontal proporcional sin inventar oscilaciones
  if (valores.length === 1) {
    const y = mapY(valores[0] ?? 0);
    return {
      linePath: `M ${PAD_X} ${fmt(y)} L ${SVG_W - PAD_X} ${fmt(y)}`,
      areaPath: `M ${PAD_X} ${fmt(y)} L ${SVG_W - PAD_X} ${fmt(y)} L ${SVG_W - PAD_X} ${SVG_H} L ${PAD_X} ${SVG_H} Z`,
      esLineaBase: false,
    };
  }

  const anchoUtil = SVG_W - PAD_X * 2;

  if (props.sparklineTipo === 'step') {
    const anchoPaso = anchoUtil / valores.length;
    const segmentos: string[] = [];
    valores.forEach((v, idx) => {
      const x1 = PAD_X + idx * anchoPaso;
      const x2 = PAD_X + (idx + 1) * anchoPaso;
      const y = mapY(v);
      if (idx === 0) {
        segmentos.push(`M ${fmt(x1)} ${fmt(y)} H ${fmt(x2)}`);
      } else {
        segmentos.push(`V ${fmt(y)} H ${fmt(x2)}`);
      }
    });
    const linePath = segmentos.join(' ');
    const areaPath = `${linePath} L ${fmt(SVG_W - PAD_X)} ${SVG_H} L ${PAD_X} ${SVG_H} Z`;
    return { linePath, areaPath, esLineaBase: false };
  }

  // Curva suavizada con Bezier cuadrática por puntos medios (no sobrepasa extremos reales)
  const puntos = valores.map((v, idx) => ({
    x: PAD_X + (idx / (valores.length - 1)) * anchoUtil,
    y: mapY(v),
  }));

  const primero = puntos[0]!;
  const ultimo = puntos[puntos.length - 1]!;
  const comandos: string[] = [`M ${fmt(primero.x)} ${fmt(primero.y)}`];

  if (puntos.length === 2) {
    comandos.push(`L ${fmt(ultimo.x)} ${fmt(ultimo.y)}`);
  } else {
    for (let i = 1; i < puntos.length - 2; i += 1) {
      const actual = puntos[i]!;
      const siguiente = puntos[i + 1]!;
      const midX = (actual.x + siguiente.x) / 2;
      const midY = (actual.y + siguiente.y) / 2;
      comandos.push(`Q ${fmt(actual.x)} ${fmt(actual.y)} ${fmt(midX)} ${fmt(midY)}`);
    }
    const penultimo = puntos[puntos.length - 2]!;
    comandos.push(`Q ${fmt(penultimo.x)} ${fmt(penultimo.y)} ${fmt(ultimo.x)} ${fmt(ultimo.y)}`);
  }

  const linePath = comandos.join(' ');
  const areaPath = `${linePath} L ${fmt(ultimo.x)} ${SVG_H} L ${fmt(primero.x)} ${SVG_H} Z`;
  return { linePath, areaPath, esLineaBase: false };
});
</script>

<style scoped lang="scss">
.kpi-sla-card {
  --kpi-accent: var(--text-muted);
  --kpi-soft: var(--surface-subtle);
  --kpi-val-color: var(--text-primary);

  position: relative;
  overflow: hidden;
  background: var(--surface-bg);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 11px 13px 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  min-height: 118px;
  transition: border-color var(--transition-ui);

  // Borde superior semáforo de 2px (oculto en tarjetas neutras)
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--kpi-accent);
  }

  &--neutral {
    --kpi-accent: var(--text-muted);
    --kpi-soft: var(--surface-subtle);

    &::before {
      display: none;
    }
  }

  &--ok {
    --kpi-accent: var(--success);
    --kpi-soft: var(--success-soft);
  }

  &--warn {
    --kpi-accent: var(--warning);
    --kpi-soft: var(--warning-soft);
  }

  &--bad {
    --kpi-accent: var(--danger);
    --kpi-soft: var(--danger-soft);
  }

  &--val-neutral {
    --kpi-val-color: var(--text-primary);
  }

  &--val-ok {
    --kpi-val-color: var(--success);
  }

  &--val-warn {
    --kpi-val-color: var(--warning);
  }

  &--val-bad {
    --kpi-val-color: var(--danger);
  }

  &__top {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__kicker {
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.055em;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__val-row {
    display: flex;
    align-items: baseline;
    gap: 5px;
    margin-top: 2px;
  }

  &__val {
    font-size: 1.32rem;
    font-weight: 700;
    letter-spacing: -0.025em;
    line-height: 1.18;
    color: var(--kpi-val-color);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    &--compact {
      font-size: 1.12rem;
      letter-spacing: -0.02em;
    }
  }

  &__val-sufijo {
    font-size: 0.74rem;
    font-weight: 500;
    color: var(--text-muted);
    white-space: nowrap;
    flex-shrink: 0;
  }

  &__sub {
    font-size: 0.72rem;
    color: var(--text-muted);
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__pill-block {
    display: flex;
    min-width: 0;
  }

  &__footer {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 8px;
    min-height: 38px;
    margin-top: auto;

    &--solo-spark {
      justify-content: flex-end;
    }

    &--ancho-completo {
      justify-content: stretch;
    }
  }

  &__pill {
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border-radius: var(--radius-pill);
    background: var(--kpi-soft);
    color: var(--kpi-accent);
    font-size: 0.68rem;
    font-weight: 600;
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
    flex-shrink: 0;

    &--destacada {
      width: 100%;
      justify-content: center;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 0.7rem;
      font-weight: 700;
      border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
    }
  }

  &__spark {
    color: var(--kpi-accent);
    height: 38px;
    flex: 1;
    min-width: 68px;
    max-width: 118px;
    display: flex;
    align-items: flex-end;

    &--compact {
      flex: 0 1 94px;
      min-width: 72px;
      max-width: 102px;
    }

    &--full {
      flex: 1 1 100%;
      max-width: 100%;
    }
  }

  &__spark-full {
    color: var(--kpi-accent);
    height: 32px;
    width: 100%;
    margin-top: auto;
    display: flex;
    align-items: flex-end;
  }

  &__svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
}

.min-w-0 {
  min-width: 0;
}
</style>
