import axios from 'axios';
import { defineStore } from 'pinia';
import type { PaginationMeta, RespuestaApi } from '@/models/auth';
import type {
  BaseSolucionesFiltrosQuery,
  BaseSolucionItem,
  CreateTicketComentarioPayload,
  CreateTicketPayload,
  CreateTicketResult,
  DashboardResumenFiltrosQuery,
  DashboardResumenResponse,
  EstadoTicket,
  FinalizarTicketApoyoPayload,
  FinalizarTicketApoyoResult,
  InformesGestionFiltrosQuery,
  InformesGestionResponse,
  MetricasFiltrosQuery,
  MetricasTicketsResponse,
  PatchTicketAlcancePayload,
  PatchTicketAlcanceResult,
  PatchTicketEstadoPayload,
  PatchTicketEstadoResult,
  PostTicketApoyoPayload,
  PostTicketApoyoResult,
  SolicitanteItem,
  TecnicoDisponible,
  Ticket,
  TicketAdjuntoItem,
  TicketApoyoDetalle,
  TicketBitacoraItem,
  TicketComentarioItem,
  TicketFiltrosQuery,
  TransferirTicketPayload,
  TransferirTicketResult,
} from '@/models/types';
import { api } from '@/services/api';
import { extraerMensajeErrorApi } from '@/stores/useRolesStore';

// 🛡️ [FASE 2.3 - TICKETS] Store Pinia conectado con el backend real (/api/tickets)

/** Estados que forman parte de la cola activa de un técnico. */
export const ESTADOS_ACTIVOS_TECNICO: readonly EstadoTicket[] = [
  'Asignado',
  'En Progreso',
  'En Espera',
  'Reabierto',
];

const TTL_CACHE_TECNICOS_MS = 5 * 60 * 1000;
let abortCargaTicketsEnVuelo: AbortController | null = null;
let secuenciaCargaTickets = 0;
let promesaTecnicosEnVuelo: Promise<TecnicoDisponible[]> | null = null;

export function esPeticionCancelada(err: unknown): boolean {
  if (axios.isCancel(err)) return true;
  if (typeof err === 'object' && err !== null) {
    const e = err as { code?: string; name?: string };
    return e.code === 'ERR_CANCELED' || e.name === 'CanceledError' || e.name === 'AbortError';
  }
  return false;
}

interface OpcionesMutacionTicket {
  omitirRecarga?: boolean;
}

interface TicketState {
  tickets: Ticket[];
  paginacionMeta: PaginationMeta | null;
  tecnicosDisponibles: TecnicoDisponible[];
  ultimaCargaTecnicosMs: number;
  ultimosFiltros: TicketFiltrosQuery;
  cargando: boolean;
  guardando: boolean;
  errorCarga: string | null;
}

export const useTicketStore = defineStore('ticket', {
  state: (): TicketState => ({
    tickets: [],
    paginacionMeta: null,
    tecnicosDisponibles: [],
    ultimaCargaTecnicosMs: 0,
    ultimosFiltros: {},
    cargando: false,
    guardando: false,
    errorCarga: null,
  }),

  getters: {
    ticketsPorDepartamentoTi: (state) => (idDepartamentoTi: number) =>
      state.tickets.filter((t) => t.id_departamento === idDepartamentoTi),

    ticketsDelTecnico: (state) => (tecnicoId: number) =>
      state.tickets.filter(
        (t) => t.id_tecnico === tecnicoId && ESTADOS_ACTIVOS_TECNICO.includes(t.estado),
      ),
  },

  actions: {
    /** Cancela cualquier petición GET /api/tickets en vuelo para evitar condiciones de carrera. */
    cancelarCargaTicketsEnCurso(): void {
      if (abortCargaTicketsEnVuelo) {
        abortCargaTicketsEnVuelo.abort();
        abortCargaTicketsEnVuelo = null;
      }
    },

    /**
     * 🛡️ [P3 - A2] Evita que la Bandeja paginada renderice cientos de filas no paginadas
     * previamente cargadas por el Dashboard Operativo o Balanceo de Cargas.
     */
    limpiarBandejaNoPaginada(): void {
      if (this.paginacionMeta === null && this.tickets.length > 0) {
        this.tickets = [];
      }
    },

    invalidarCacheTecnicos(): void {
      this.ultimaCargaTecnicosMs = 0;
    },

    /** Carga tickets desde GET /api/tickets aplicando filtros opcionales, paginación server-side y cancelación de carreras. */
    async cargarTickets(filtros: TicketFiltrosQuery = {}): Promise<Ticket[]> {
      this.cancelarCargaTicketsEnCurso();
      const controller = new AbortController();
      abortCargaTicketsEnVuelo = controller;
      const seq = ++secuenciaCargaTickets;

      this.cargando = true;
      this.errorCarga = null;
      this.ultimosFiltros = { ...filtros };
      try {
        const params: Record<string, string | number | boolean> = {};
        for (const [clave, valor] of Object.entries(filtros)) {
          if (valor === undefined || valor === '') continue;
          if (clave === 'estados' && Array.isArray(valor)) {
            if (valor.length > 0) {
              params.estados = valor.join(',');
            }
            continue;
          }
          params[clave] = valor as string | number | boolean;
        }
        const { data: respuesta } = await api.get<RespuestaApi<Ticket[]>>('/tickets', {
          params,
          signal: controller.signal,
        });
        if (seq !== secuenciaCargaTickets) {
          return this.tickets;
        }
        const lista = Array.isArray(respuesta.data) ? respuesta.data : [];
        this.tickets = lista;
        this.paginacionMeta = respuesta.pagination ?? null;
        return lista;
      } catch (err: unknown) {
        if (esPeticionCancelada(err)) {
          return this.tickets;
        }
        const mensaje = extraerMensajeErrorApi(err, 'No fue posible cargar los tickets.');
        if (seq === secuenciaCargaTickets) {
          this.errorCarga = mensaje;
        }
        throw new Error(mensaje, { cause: err });
      } finally {
        if (seq === secuenciaCargaTickets) {
          this.cargando = false;
          if (abortCargaTicketsEnVuelo === controller) {
            abortCargaTicketsEnVuelo = null;
          }
        }
      }
    },

    /**
     * Consulta paginada server-side en GET /api/tickets sin sobrescribir ni cancelar la bandeja global del store.
     * Ideal para vistas con múltiples colas independientes (Balanceo de Cargas, Dashboard Operativo).
     */
    async consultarTicketsPaginados(
      filtros: TicketFiltrosQuery = {},
      signal?: AbortSignal,
    ): Promise<{ data: Ticket[]; pagination: PaginationMeta }> {
      try {
        const params: Record<string, string | number | boolean> = {
          page: filtros.page ?? 1,
          limit: filtros.limit ?? 25,
        };
        for (const [clave, valor] of Object.entries(filtros)) {
          if (valor === undefined || valor === '' || clave === 'page' || clave === 'limit') continue;
          if (clave === 'estados' && Array.isArray(valor)) {
            if (valor.length > 0) {
              params.estados = valor.join(',');
            }
            continue;
          }
          params[clave] = valor as string | number | boolean;
        }
        const { data: respuesta } = await api.get<RespuestaApi<Ticket[]>>('/tickets', {
          params,
          ...(signal ? { signal } : {}),
        });
        const lista = Array.isArray(respuesta.data) ? respuesta.data : [];
        const limit = Number(params.limit);
        const page = Number(params.page);
        return {
          data: lista,
          pagination: respuesta.pagination ?? {
            total: lista.length,
            page,
            limit,
            total_pages: Math.max(1, Math.ceil(lista.length / Math.max(1, limit))),
          },
        };
      } catch (err: unknown) {
        if (esPeticionCancelada(err)) {
          throw err;
        }
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible cargar los tickets.'), {
          cause: err,
        });
      }
    },

    /** Consulta puntual de un ticket por folio sin alterar la página actual de la bandeja. */
    async buscarTicketPorFolio(folio: string): Promise<Ticket | null> {
      try {
        const { data: respuesta } = await api.get<RespuestaApi<Ticket[]>>('/tickets', {
          params: { folio: folio.trim(), page: 1, limit: 1 },
        });
        const lista = Array.isArray(respuesta.data) ? respuesta.data : [];
        return lista[0] ?? null;
      } catch {
        return null;
      }
    },

    /** Registra un nuevo ticket en POST /api/tickets (retorna id, folio y estado inicial). */
    async crearTicket(payload: CreateTicketPayload): Promise<CreateTicketResult> {
      this.guardando = true;
      try {
        const { data: respuesta } = await api.post<RespuestaApi<CreateTicketResult>>(
          '/tickets',
          payload,
        );
        return respuesta.data;
      } catch (err: unknown) {
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible registrar el ticket.'), {
          cause: err,
        });
      } finally {
        this.guardando = false;
      }
    },

    /** Ejecuta una transición de estado / asignación en PATCH /api/tickets/:id/estado y recarga la lista. */
    async cambiarEstadoTicket(
      idTicket: number,
      payload: PatchTicketEstadoPayload,
      opciones: OpcionesMutacionTicket = {},
    ): Promise<PatchTicketEstadoResult> {
      this.guardando = true;
      try {
        const { data: respuesta } = await api.patch<RespuestaApi<PatchTicketEstadoResult>>(
          `/tickets/${idTicket}/estado`,
          payload,
        );
        if (!opciones.omitirRecarga) {
          await this.cargarTickets(this.ultimosFiltros);
        }
        return respuesta.data;
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible actualizar el estado del ticket.'),
          { cause: err },
        );
      } finally {
        this.guardando = false;
      }
    },

    // 🛡️ [FASE 3.3 - TICKETS] Transferencia de ticket hacia otra Sub-Gerencia TI
    async transferirTicket(
      idTicket: number,
      payload: TransferirTicketPayload,
      opciones: OpcionesMutacionTicket = {},
    ): Promise<TransferirTicketResult> {
      this.guardando = true;
      try {
        const { data: respuesta } = await api.patch<RespuestaApi<TransferirTicketResult>>(
          `/tickets/${idTicket}/transferir`,
          payload,
        );
        if (!opciones.omitirRecarga) {
          await this.cargarTickets(this.ultimosFiltros);
        }
        return respuesta.data;
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible transferir el ticket de área TI.'),
          { cause: err },
        );
      } finally {
        this.guardando = false;
      }
    },

    // 🛡️ [TICKET COMPARTIDO] Consulta, incorporación y finalización de técnicos de apoyo
    async cargarApoyosTicket(idTicket: number): Promise<TicketApoyoDetalle[]> {
      try {
        const { data: respuesta } = await api.get<RespuestaApi<TicketApoyoDetalle[]>>(
          `/tickets/${idTicket}/apoyos`,
        );
        return Array.isArray(respuesta.data) ? respuesta.data : [];
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible consultar los técnicos de apoyo del ticket.'),
          { cause: err },
        );
      }
    },

    async agregarApoyoTicket(
      idTicket: number,
      payload: PostTicketApoyoPayload,
      opciones: OpcionesMutacionTicket = {},
    ): Promise<PostTicketApoyoResult> {
      this.guardando = true;
      try {
        const { data: respuesta } = await api.post<RespuestaApi<PostTicketApoyoResult>>(
          `/tickets/${idTicket}/apoyos`,
          payload,
        );
        if (!opciones.omitirRecarga) {
          await this.cargarTickets(this.ultimosFiltros);
        }
        return respuesta.data;
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible incorporar el técnico de apoyo.'),
          { cause: err },
        );
      } finally {
        this.guardando = false;
      }
    },

    async finalizarApoyoTicket(
      idTicket: number,
      idTecnico: number,
      payload: FinalizarTicketApoyoPayload = {},
      opciones: OpcionesMutacionTicket = {},
    ): Promise<FinalizarTicketApoyoResult> {
      this.guardando = true;
      try {
        const { data: respuesta } = await api.patch<RespuestaApi<FinalizarTicketApoyoResult>>(
          `/tickets/${idTicket}/apoyos/${idTecnico}/finalizar`,
          payload,
        );
        if (!opciones.omitirRecarga) {
          await this.cargarTickets(this.ultimosFiltros);
        }
        return respuesta.data;
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible finalizar la participación de apoyo.'),
          { cause: err },
        );
      } finally {
        this.guardando = false;
      }
    },

    // 🛡️ [CAMBIO DE ALCANCE EN SITIO] Reclasificación controlada de catálogo dentro de la misma sub-gerencia
    async reclasificarAlcanceTicket(
      idTicket: number,
      payload: PatchTicketAlcancePayload,
      opciones: OpcionesMutacionTicket = {},
    ): Promise<PatchTicketAlcanceResult> {
      this.guardando = true;
      try {
        const { data: respuesta } = await api.patch<RespuestaApi<PatchTicketAlcanceResult>>(
          `/tickets/${idTicket}/alcance`,
          payload,
        );
        if (!opciones.omitirRecarga) {
          await this.cargarTickets(this.ultimosFiltros);
        }
        return respuesta.data;
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible reclasificar el alcance del ticket.'),
          { cause: err },
        );
      } finally {
        this.guardando = false;
      }
    },

    /** Consulta la bitácora cronológica de auditoría en GET /api/tickets/:id/bitacora. */
    async cargarBitacora(idTicket: number): Promise<TicketBitacoraItem[]> {
      try {
        const { data: respuesta } = await api.get<RespuestaApi<TicketBitacoraItem[]>>(
          `/tickets/${idTicket}/bitacora`,
        );
        return Array.isArray(respuesta.data) ? respuesta.data : [];
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible consultar la bitácora del ticket.'),
          { cause: err },
        );
      }
    },

    /**
     * Carga técnicos activos disponibles para asignación desde GET /api/tickets/tecnicos.
     * Reutiliza caché en memoria con TTL + deduplicación in-flight y evita sobrescribir el listado global
     * cuando un diálogo solicita únicamente los técnicos de un departamento específico.
     */
    async cargarTecnicosDisponibles(
      idDepartamento?: number,
      forzar = false,
    ): Promise<TecnicoDisponible[]> {
      const cacheVigente =
        !forzar &&
        this.tecnicosDisponibles.length > 0 &&
        Date.now() - this.ultimaCargaTecnicosMs < TTL_CACHE_TECNICOS_MS;

      if (!cacheVigente) {
        if (!promesaTecnicosEnVuelo || forzar) {
          promesaTecnicosEnVuelo = (async () => {
            try {
              const { data: respuesta } =
                await api.get<RespuestaApi<TecnicoDisponible[]>>('/tickets/tecnicos');
              const lista = Array.isArray(respuesta.data) ? respuesta.data : [];
              this.tecnicosDisponibles = lista;
              this.ultimaCargaTecnicosMs = Date.now();
              return lista;
            } catch (err: unknown) {
              throw new Error(
                extraerMensajeErrorApi(err, 'No fue posible cargar los técnicos disponibles.'),
                { cause: err },
              );
            } finally {
              promesaTecnicosEnVuelo = null;
            }
          })();
        }
        await promesaTecnicosEnVuelo;
      }

      if (idDepartamento !== undefined) {
        return this.tecnicosDisponibles.filter(
          (t) => Number(t.id_departamento) === Number(idDepartamento),
        );
      }

      return this.tecnicosDisponibles;
    },

    /**
     * 🛡️ [C2 - ESCALABILIDAD] Consulta técnicos activos enriquecidos con su carga activa real
     * desde PostgreSQL (GET /api/tickets/tecnicos?incluir_carga=true), evitando descargar tickets completos.
     */
    async cargarTecnicosConCarga(
      idDepartamento?: number,
      signal?: AbortSignal,
    ): Promise<TecnicoDisponible[]> {
      try {
        const params: Record<string, string | number | boolean> = { incluir_carga: true };
        if (idDepartamento !== undefined) {
          params.id_departamento = idDepartamento;
        }
        const { data: respuesta } = await api.get<RespuestaApi<TecnicoDisponible[]>>(
          '/tickets/tecnicos',
          { params, ...(signal ? { signal } : {}) },
        );
        return Array.isArray(respuesta.data) ? respuesta.data : [];
      } catch (err: unknown) {
        if (esPeticionCancelada(err)) {
          throw err;
        }
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar la carga activa de técnicos.'),
          { cause: err },
        );
      }
    },

    // 🛡️ [FASE 3.1 - SOLICITANTES] Búsqueda de solicitantes registrados en GET /api/tickets/solicitantes
    async buscarSolicitantes(q?: string, idDepartamento?: number): Promise<SolicitanteItem[]> {
      try {
        const params: Record<string, string | number> = {};
        if (q?.trim()) params.q = q.trim();
        if (idDepartamento && idDepartamento > 0) params.id_departamento = idDepartamento;

        const { data: respuesta } = await api.get<RespuestaApi<SolicitanteItem[]>>(
          '/tickets/solicitantes',
          { params },
        );
        return Array.isArray(respuesta.data) ? respuesta.data : [];
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible consultar el directorio de solicitantes.'),
          { cause: err },
        );
      }
    },

    limpiarTickets(): void {
      this.tickets = [];
      this.paginacionMeta = null;
      this.tecnicosDisponibles = [];
      this.errorCarga = null;
    },

    // 🛡️ [FASE 2.4 - TICKETS] Comentarios y Adjuntos

    async cargarComentarios(idTicket: number): Promise<TicketComentarioItem[]> {
      try {
        const { data: respuesta } = await api.get<RespuestaApi<TicketComentarioItem[]>>(
          `/tickets/${idTicket}/comentarios`,
        );
        return Array.isArray(respuesta.data) ? respuesta.data : [];
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar los comentarios del ticket.'),
          { cause: err },
        );
      }
    },

    async crearComentario(idTicket: number, payload: CreateTicketComentarioPayload): Promise<void> {
      this.guardando = true;
      try {
        await api.post(`/tickets/${idTicket}/comentarios`, payload);
      } catch (err: unknown) {
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible publicar el comentario.'), {
          cause: err,
        });
      } finally {
        this.guardando = false;
      }
    },

    // 🛡️ [FASE 3.0 - COMENTARIOS] Anulación lógica (tachado) auditada de comentario manual
    async anularComentario(idTicket: number, comentarioId: number): Promise<void> {
      this.guardando = true;
      try {
        await api.patch(`/tickets/${idTicket}/comentarios/${comentarioId}/anular`);
      } catch (err: unknown) {
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible anular el comentario.'), {
          cause: err,
        });
      } finally {
        this.guardando = false;
      }
    },

    async cargarAdjuntos(idTicket: number): Promise<TicketAdjuntoItem[]> {
      try {
        const { data: respuesta } = await api.get<RespuestaApi<TicketAdjuntoItem[]>>(
          `/tickets/${idTicket}/adjuntos`,
        );
        return Array.isArray(respuesta.data) ? respuesta.data : [];
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar los archivos adjuntos.'),
          { cause: err },
        );
      }
    },

    async subirAdjunto(idTicket: number, archivo: File): Promise<void> {
      this.guardando = true;
      try {
        const formData = new FormData();
        formData.append('archivo', archivo);

        await api.post(`/tickets/${idTicket}/adjuntos`, formData, {
          // Eliminar Content-Type JSON por defecto para que el navegador genere el boundary multipart
          transformRequest: [
            (data, headers) => {
              headers?.delete?.('Content-Type');
              return data;
            },
          ],
        });
      } catch (err: unknown) {
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible subir el archivo adjunto.'), {
          cause: err,
        });
      } finally {
        this.guardando = false;
      }
    },

    async obtenerBlobAdjunto(idTicket: number, adjuntoId: number): Promise<Blob> {
      try {
        const { data } = await api.get<Blob>(
          `/tickets/${idTicket}/adjuntos/${adjuntoId}/descargar`,
          { responseType: 'blob' },
        );
        return data;
      } catch (err: unknown) {
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible descargar el archivo.'), {
          cause: err,
        });
      }
    },

    // 🛡️ [FASE 3.5 - VISTAS] Consulta del motor SQL de relojes reales y KPIs (GET /api/tickets/metricas)
    async cargarMetricas(
      filtros: MetricasFiltrosQuery = {},
      signal?: AbortSignal,
    ): Promise<MetricasTicketsResponse> {
      try {
        const params = Object.fromEntries(
          Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== ''),
        );
        const { data: respuesta } = await api.get<RespuestaApi<MetricasTicketsResponse>>(
          '/tickets/metricas',
          { params, ...(signal ? { signal } : {}) },
        );
        return respuesta.data;
      } catch (err: unknown) {
        if (esPeticionCancelada(err)) {
          throw err;
        }
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar las métricas reales de SLA.'),
          { cause: err },
        );
      }
    },

    // 🛡️ [C2 - ESCALABILIDAD] Agregados ligeros para el Dashboard Operativo (GET /api/tickets/dashboard-resumen)
    async cargarDashboardResumen(
      filtros: DashboardResumenFiltrosQuery = {},
      signal?: AbortSignal,
    ): Promise<DashboardResumenResponse> {
      try {
        const params = Object.fromEntries(
          Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== ''),
        );
        const { data: respuesta } = await api.get<RespuestaApi<DashboardResumenResponse>>(
          '/tickets/dashboard-resumen',
          { params, ...(signal ? { signal } : {}) },
        );
        return respuesta.data;
      } catch (err: unknown) {
        if (esPeticionCancelada(err)) {
          throw err;
        }
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar el resumen del tablero operativo.'),
          { cause: err },
        );
      }
    },

    // 🛡️ [RBAC REPORTES-SLA] Consulta dedicada de Reportes y SLAs con candado Anti-IDOR en servidor (GET /api/tickets/reportes)
    async cargarReportesSla(
      filtros: MetricasFiltrosQuery = {},
      signal?: AbortSignal,
    ): Promise<MetricasTicketsResponse> {
      try {
        const params = Object.fromEntries(
          Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== ''),
        );
        const { data: respuesta } = await api.get<RespuestaApi<MetricasTicketsResponse>>(
          '/tickets/reportes',
          { params, ...(signal ? { signal } : {}) },
        );
        return respuesta.data;
      } catch (err: unknown) {
        if (esPeticionCancelada(err)) {
          throw err;
        }
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar los reportes y métricas de SLA.'),
          { cause: err },
        );
      }
    },

    // 🛡️ [INFORMES DE GESTIÓN POR ROL] Consulta independiente adaptada al rol en sesión (GET /api/tickets/informes-gestion)
    async cargarInformesGestion(
      filtros: InformesGestionFiltrosQuery = {},
      signal?: AbortSignal,
    ): Promise<InformesGestionResponse> {
      try {
        const params = Object.fromEntries(
          Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== ''),
        );
        const { data: respuesta } = await api.get<RespuestaApi<InformesGestionResponse>>(
          '/tickets/informes-gestion',
          { params, ...(signal ? { signal } : {}) },
        );
        return respuesta.data;
      } catch (err: unknown) {
        if (esPeticionCancelada(err)) {
          throw err;
        }
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar el Informe de Gestión.'),
          { cause: err },
        );
      }
    },

    // 🛡️ [FASE 3.5 / 4.3 - VISTAS] Consulta paginada server-side (sin PII) de Base de Soluciones
    async cargarBaseSolucionesPaginadas(
      filtros: BaseSolucionesFiltrosQuery = {},
    ): Promise<{ data: BaseSolucionItem[]; pagination: PaginationMeta }> {
      try {
        const params = Object.fromEntries(
          Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== ''),
        );
        const { data: respuesta } = await api.get<RespuestaApi<BaseSolucionItem[]>>(
          '/tickets/base-soluciones',
          { params },
        );
        const lista = Array.isArray(respuesta.data) ? respuesta.data : [];
        const limit = Number(filtros.limit ?? 10);
        const page = Number(filtros.page ?? 1);
        return {
          data: lista,
          pagination: respuesta.pagination ?? {
            total: lista.length,
            page,
            limit,
            total_pages: Math.max(1, Math.ceil(lista.length / Math.max(1, limit))),
          },
        };
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible consultar la Base de Soluciones.'),
          { cause: err },
        );
      }
    },

    // 🛡️ [FASE 3.5 - VISTAS] Consulta acotada (sin PII) de Base de Soluciones (GET /api/tickets/base-soluciones)
    async cargarBaseSoluciones(
      filtros: BaseSolucionesFiltrosQuery = {},
    ): Promise<BaseSolucionItem[]> {
      try {
        const params = Object.fromEntries(
          Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== ''),
        );
        const { data: respuesta } = await api.get<RespuestaApi<BaseSolucionItem[]>>(
          '/tickets/base-soluciones',
          { params },
        );
        return Array.isArray(respuesta.data) ? respuesta.data : [];
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible consultar la Base de Soluciones.'),
          { cause: err },
        );
      }
    },
  },
});
