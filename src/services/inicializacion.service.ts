import axios from 'axios';
import type { ErrorApiBackend, RespuestaApi } from '@/models/auth';
import { api } from '@/services/api';

/**
 * Conteos exactos de las 7 tablas base devueltos por `GET /api/inicializacion/estado`
 * y `POST /api/inicializacion/ejecutar`.
 */
export interface ConteosInicializacion {
  roles: number;
  oficinas: number;
  tipo_departamentos: number;
  departamentos: number;
  prioridades: number;
  catalogo_incidencias: number;
  configuraciones_generales: number;
}

export type ClaveTablaInicializacion = keyof ConteosInicializacion;

/** Contrato exacto de `data` en las respuestas del módulo de inicialización. */
export interface EstadoInicializacion {
  inicializado: boolean;
  pendiente: boolean;
  conteos: ConteosInicializacion;
  esperados: ConteosInicializacion;
}

export interface ResultadoEjecucionInicializacion {
  estado: EstadoInicializacion;
  mensaje: string;
}

function normalizarConteos(origen?: Partial<ConteosInicializacion> | null): ConteosInicializacion {
  return {
    roles: Number(origen?.roles ?? 0),
    oficinas: Number(origen?.oficinas ?? 0),
    tipo_departamentos: Number(origen?.tipo_departamentos ?? 0),
    departamentos: Number(origen?.departamentos ?? 0),
    prioridades: Number(origen?.prioridades ?? 0),
    catalogo_incidencias: Number(origen?.catalogo_incidencias ?? 0),
    configuraciones_generales: Number(origen?.configuraciones_generales ?? 0),
  };
}

function normalizarEstado(origen?: Partial<EstadoInicializacion> | null): EstadoInicializacion {
  const conteos = normalizarConteos(origen?.conteos);
  const esperados = normalizarConteos(origen?.esperados);
  const pendiente = Boolean(origen?.pendiente);

  return {
    inicializado: typeof origen?.inicializado === 'boolean' ? origen.inicializado : !pendiente,
    pendiente,
    conteos,
    esperados,
  };
}

function extraerMensajeError(err: unknown, fallback: string): string {
  if (axios.isAxiosError<ErrorApiBackend>(err)) {
    const mensajeApi = err.response?.data?.message;
    if (typeof mensajeApi === 'string' && mensajeApi.trim()) {
      return mensajeApi.trim();
    }
    if (!err.response) {
      return 'No se pudo conectar con el servidor. Verifica que el backend esté activo y accesible.';
    }
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
}

/** Consulta el conteo actual y mínimos esperados de las 7 tablas base del sistema. */
export async function obtenerEstadoInicializacion(): Promise<EstadoInicializacion> {
  try {
    const { data } = await api.get<RespuestaApi<EstadoInicializacion>>('/inicializacion/estado');
    if (!data?.data) {
      throw new Error('El servidor devolvió una respuesta incompleta del estado de inicialización.');
    }
    return normalizarEstado(data.data);
  } catch (err: unknown) {
    throw new Error(
      extraerMensajeError(err, 'No fue posible consultar el estado de inicialización.'),
      { cause: err },
    );
  }
}

/** Ejecuta de forma idempotente la carga de catálogos base (Fase 2) bajo `pg_advisory_lock`. */
export async function ejecutarInicializacion(): Promise<ResultadoEjecucionInicializacion> {
  try {
    const { data } = await api.post<RespuestaApi<EstadoInicializacion>>(
      '/inicializacion/ejecutar',
      undefined,
      { timeout: 60000 },
    );
    if (!data?.data) {
      throw new Error('El servidor no devolvió el estado actualizado tras la inicialización.');
    }
    return {
      estado: normalizarEstado(data.data),
      mensaje:
        typeof data.message === 'string' && data.message.trim()
          ? data.message.trim()
          : 'Inicialización de datos base ejecutada correctamente.',
    };
  } catch (err: unknown) {
    throw new Error(
      extraerMensajeError(err, 'No fue posible ejecutar la carga inicial de catálogos base.'),
      { cause: err },
    );
  }
}
