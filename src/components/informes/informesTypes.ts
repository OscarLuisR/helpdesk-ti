import type { ChartConfiguration } from 'chart.js';

export type EstadoSemaforoInforme = 'ok' | 'warn' | 'bad' | 'neutral';

export type ConfigGraficoInforme =
  | ChartConfiguration<'doughnut', number[], string>
  | ChartConfiguration<'bar', number[], string>
  | ChartConfiguration<'line', number[], string>
  | ChartConfiguration<'bar' | 'line', number[], string>;

export interface InformesChartCanvasExpose {
  toPng: () => string;
}

export interface PdfKpiItem {
  titulo: string;
  valor: string;
  subtitulo: string;
  pildora?: string;
  estado: EstadoSemaforoInforme;
}

export interface PdfGraficoItem {
  titulo: string;
  subtitulo: string;
  imgSrc: string;
}

export interface PdfFilaTrazabilidad {
  key: string;
  codigo: string;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  metricaPrimariaValor: string;
  metricaSecundaria: string;
  etiquetaSemaforo: string;
  semaforo: 'ok' | 'warn' | 'bad' | 'info';
}

export interface PdfAnexoTabla {
  titulo: string;
  subtitulo: string;
  columnas: string[];
  filas: string[][];
}
