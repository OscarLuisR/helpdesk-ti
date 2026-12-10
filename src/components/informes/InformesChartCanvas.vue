<!-- 🛡️ [INFORMES DE GESTIÓN - BLOQUE 3] Wrapper Chart.js con captura PNG HD (2x) para PDF Institucional -->
<template>
  <div class="informes-chart-wrap" :style="{ height: `${height}px` }">
    <canvas ref="canvasRef" :aria-label="ariaLabel" role="img" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Chart from 'chart.js/auto';
import type { ChartConfiguration, ChartType, Plugin } from 'chart.js';
import type { ConfigGraficoInforme, InformesChartCanvasExpose } from './informesTypes';

interface Props {
  config: ConfigGraficoInforme;
  height?: number;
  centerTotal?: string;
  centerCaption?: string;
  ariaLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  height: 225,
  centerTotal: '',
  centerCaption: '',
  ariaLabel: 'Gráfico estadístico del informe de gestión',
});

const canvasRef = ref<HTMLCanvasElement | null>(null);
let chartInstance: Chart<ChartType, number[], string> | null = null;

function leerTokenColor(variable: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const valor = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return valor || fallback;
}

function crearPluginTextoCentro(): Plugin<ChartType> {
  return {
    id: 'informesCenterText',
    afterDraw(chart) {
      if (!props.centerTotal) return;
      const meta = chart.getDatasetMeta(0);
      const primerArco = meta.data[0];
      if (!primerArco) return;

      const { ctx } = chart;
      const cx = primerArco.x;
      const cy = primerArco.y;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = leerTokenColor('--text-primary', '#0F172A');
      ctx.font = '700 20px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText(props.centerTotal, cx, props.centerCaption ? cy - 8 : cy);

      if (props.centerCaption) {
        ctx.fillStyle = leerTokenColor('--text-muted', '#64748B');
        ctx.font = '600 11px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText(props.centerCaption, cx, cy + 12);
      }
      ctx.restore();
    },
  };
}

function destruirGrafico(): void {
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
}

function construirGrafico(): void {
  destruirGrafico();
  const canvas = canvasRef.value;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cfgBase = props.config as unknown as ChartConfiguration<ChartType, number[], string>;
  const datasetsPlanos = cfgBase.data.datasets.map((ds) => ({
    ...ds,
    data: [...ds.data],
  }));

  const pluginsActivos: Plugin<ChartType>[] = [...(cfgBase.plugins ?? [])];
  if (props.centerTotal) {
    pluginsActivos.push(crearPluginTextoCentro());
  }

  const configuracionFinal: ChartConfiguration<ChartType, number[], string> = {
    type: cfgBase.type,
    data: {
      ...cfgBase.data,
      labels: cfgBase.data.labels ? [...cfgBase.data.labels] : [],
      datasets: datasetsPlanos,
    },
    options: {
      ...(cfgBase.options ?? {}),
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      devicePixelRatio: 2,
    },
    plugins: pluginsActivos,
  };

  chartInstance = new Chart(ctx, configuracionFinal);
}

function toPng(): string {
  if (!chartInstance || !canvasRef.value) return '';
  chartInstance.update('none');

  const origen = canvasRef.value;
  if (origen.width === 0 || origen.height === 0) {
    return chartInstance.toBase64Image('image/png', 1.0);
  }

  const destino = document.createElement('canvas');
  destino.width = origen.width;
  destino.height = origen.height;
  const ctxDestino = destino.getContext('2d');
  if (!ctxDestino) {
    return chartInstance.toBase64Image('image/png', 1.0);
  }

  ctxDestino.fillStyle = '#FFFFFF';
  ctxDestino.fillRect(0, 0, destino.width, destino.height);
  ctxDestino.drawImage(origen, 0, 0);
  return destino.toDataURL('image/png', 1.0);
}

watch(
  () => [props.config, props.centerTotal, props.centerCaption],
  () => {
    construirGrafico();
  },
  { deep: true },
);

onMounted(() => {
  construirGrafico();
});

onBeforeUnmount(() => {
  destruirGrafico();
});

defineExpose<InformesChartCanvasExpose>({
  toPng,
});
</script>

<style scoped lang="scss">
.informes-chart-wrap {
  position: relative;
  width: 100%;
  min-height: 180px;
}
</style>
