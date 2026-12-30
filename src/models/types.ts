export type RolUsuario =
  | 'MESA_TECNICA'
  | 'GERENTE_AREA'
  | 'TECNICO'
  | 'DIRECTOR'
  | 'ADMINISTRADOR';

export type Prioridad = 'Crítica' | 'Alta' | 'Media' | 'Baja';

export type EstadoTicket =
  | 'Abierto'
  | 'Asignado'
  | 'En Progreso'
  | 'En Espera'
  | 'Resuelto - Por Verificar'
  | 'Cerrado'
  | 'No Resuelto'
  | 'Cancelado'
  | 'Reabierto';

// 🛡️ [FASE 3.3 - TICKETS] Motivos tipificados de pausa y tipos oficiales de cierre
export const MOTIVOS_PAUSA = [
  'Esperando repuesto/compra',
  'Proveedor externo',
  'Usuario no disponible',
  'Esperando autorización',
] as const;

export type MotivoPausa = (typeof MOTIVOS_PAUSA)[number];

export const TIPOS_CIERRE = ['Confirmado', 'Administrativo'] as const;

export type TipoCierre = (typeof TIPOS_CIERRE)[number];

// 🛡️ [FASE 2.3 - TICKETS] Contratos reales alineados con fn_get_tickets, fn_post_tickets, fn_patch_ticket_estado y fn_get_ticket_bitacora

export interface Ticket {
  id: number;
  folio: string;
  estado: EstadoTicket;
  descripcion_incidencia: string;
  id_usuario_solicitante: number | null;
  // 🛡️ [FASE 3.1 - SOLICITANTES] Relación normalizada hacia public.solicitantes
  id_solicitante: number;
  solicitante: string;
  solicitante_nick: string | null;
  solicitante_telefono: string;
  id_departamento_solicitante: number;
  departamento_solicitante: string;
  id_oficina_solicitante?: number;
  codigo_oficina_solicitante?: string;
  oficina_solicitante?: string;
  id_catalogo: number;
  catalogo_incidencia: string;
  id_prioridad: number;
  prioridad: string;
  tiempo_max_asignacion_minutos: number;
  tiempo_meta_resolucion_horas: number;
  activa_suplencia: boolean;
  id_departamento: number;
  codigo_departamento: string;
  departamento: string;
  id_tecnico: number | null;
  tecnico: string | null;
  id_usuario_creador: number;
  usuario_creador: string;
  fecha_creacion: string;
  fecha_asignacion: string | null;
  fecha_inicio_atencion: string | null;
  fecha_resolucion: string | null;
  fecha_cierre: string | null;
  causa_raiz: string | null;
  solucion_aplicada: string | null;
  conformidad_usuario: boolean | null;
  // 🛡️ [FASE 3.3 - TICKETS] Tipo de cierre registrado (Confirmado vs Administrativo)
  tipo_cierre: TipoCierre | null;
  // 🛡️ [TICKET COMPARTIDO / ALCANCE] Apoyos activos y marca de reclasificación
  apoyos_activos?: TicketApoyoResumen[];
  cantidad_apoyos_activos?: number;
  tuvo_cambio_alcance?: boolean;
  // 🛡️ [TABLERO ÁREA TAB 2] Metadatos calculados server-side sobre la página devuelta
  motivo_pausa_actual?: string | null;
  tiempo_pausa_minutos?: number | null;
  fecha_inicio_pausa_actual?: string | null;
  minutos_espera_asignacion?: number | null;
  sla_asignacion_vencido?: boolean | null;
}

export interface TicketApoyoResumen {
  id_tecnico: number;
  tecnico: string;
  nick_tecnico: string;
  fecha_inicio_apoyo: string;
}

export interface TicketApoyoDetalle {
  id: number;
  id_ticket: number;
  id_tecnico: number;
  tecnico: string;
  nick_tecnico: string;
  id_usuario_asigna: number;
  usuario_asigna: string;
  id_usuario_finaliza: number | null;
  usuario_finaliza: string | null;
  fecha_inicio_apoyo: string;
  fecha_fin_apoyo: string | null;
  nota_incorporacion: string | null;
  nota_finalizacion: string | null;
  activo: boolean;
  minutos_efectivos: number;
  minutos_pausa: number;
}

export interface PostTicketApoyoPayload {
  id_tecnico: number;
  nota?: string;
}

export interface PostTicketApoyoResult {
  id: number;
  id_ticket: number;
  folio: string;
  id_tecnico: number;
  tecnico: string;
  fecha_inicio_apoyo: string;
}

export interface FinalizarTicketApoyoPayload {
  nota?: string;
}

export interface FinalizarTicketApoyoResult {
  id: number;
  id_ticket: number;
  folio: string;
  id_tecnico: number;
  tecnico: string;
  fecha_inicio_apoyo: string;
  fecha_fin_apoyo: string;
}

export interface PatchTicketAlcancePayload {
  id_catalogo_nuevo: number;
  motivo: string;
  cantidad_equipos_afectados?: number | null;
}

export interface PatchTicketAlcanceResult {
  id: number;
  folio: string;
  id_catalogo_anterior: number;
  catalogo_anterior: string;
  id_catalogo_nuevo: number;
  catalogo_nuevo: string;
  id_prioridad_anterior: number;
  prioridad_anterior: string;
  id_prioridad_nuevo: number;
  prioridad_nuevo: string;
  cantidad_equipos_afectados: number | null;
  fecha_registro: string;
}

export type TipoEventoBitacora =
  | 'CAMBIO_ESTADO'
  | 'TRANSFERENCIA'
  | 'APOYO_AGREGADO'
  | 'APOYO_FINALIZADO'
  | 'CAMBIO_ALCANCE';

// 🛡️ [FASE 3.1 - SOLICITANTES] Catálogo normalizado de solicitantes de tickets
export interface SolicitanteItem {
  id: number;
  nombre_completo: string;
  telefono: string;
  id_departamento: number;
  departamento: string;
  id_oficina?: number;
  codigo_oficina?: string;
  oficina?: string;
  is_activo: boolean;
  fecha_creacion: string;
}

export interface CreateTicketPayload {
  id_solicitante?: number;
  // 🛡️ [FASE 3.2 - SOLICITANTES] Confirmación explícita para actualizar datos del solicitante en su mismo departamento
  actualizar_solicitante?: boolean;
  id_oficina_solicitante: number;
  id_departamento_solicitante: number;
  solicitante_nombre?: string;
  solicitante_telefono?: string;
  id_catalogo: number;
  descripcion_incidencia: string;
  // 🛡️ [FASE 3.3 - TICKETS] Cierre Directo Nivel 1 en apertura
  cierre_directo_n1?: boolean;
  causa_raiz?: string;
  solucion_aplicada?: string;
  conformidad_usuario?: boolean;
  comentario?: string;
}

export interface CreateTicketResult {
  id: number;
  folio: string;
  estado: EstadoTicket;
  fecha_creacion: string;
}

export interface PatchTicketEstadoPayload {
  estado_nuevo: EstadoTicket;
  id_tecnico?: number;
  motivo_pausa?: MotivoPausa;
  comentario?: string;
  causa_raiz?: string;
  solucion_aplicada?: string;
  conformidad_usuario?: boolean;
  tipo_cierre?: TipoCierre;
}

export interface PatchTicketEstadoResult {
  id: number;
  folio: string;
  estado_anterior: EstadoTicket;
  estado_nuevo: EstadoTicket;
  id_tecnico: number | null;
  fecha_registro: string;
}

// 🛡️ [FASE 3.3 - TICKETS] Contratos de transferencia entre Sub-Áreas TI
export interface TransferirTicketPayload {
  id_departamento_nuevo: number;
  comentario: string;
}

export interface TransferirTicketResult {
  id: number;
  folio: string;
  id_departamento_anterior: number;
  departamento_anterior: string;
  id_departamento_nuevo: number;
  departamento_nuevo: string;
  estado_anterior: EstadoTicket;
  estado_nuevo: EstadoTicket;
  fecha_registro: string;
}

export interface TicketBitacoraItem {
  id: number;
  id_ticket: number;
  id_usuario_accion: number;
  usuario_accion: string;
  codigo_rol_accion: string;
  rol_accion: string;
  estado_anterior: EstadoTicket | null;
  estado_nuevo: EstadoTicket;
  motivo_pausa: MotivoPausa | null;
  comentario: string | null;
  fecha_registro: string;
  // 🛡️ [FASE 3.3 - TICKETS] Trazabilidad de transferencias, tipo de cierre y suplencia
  id_departamento_anterior: number | null;
  departamento_anterior: string | null;
  id_departamento_nuevo: number | null;
  departamento_nuevo: string | null;
  tipo_cierre: TipoCierre | null;
  es_suplencia: boolean;
  tipo_evento?: TipoEventoBitacora;
  id_catalogo_anterior?: number | null;
  catalogo_anterior?: string | null;
  id_catalogo_nuevo?: number | null;
  catalogo_nuevo?: string | null;
  id_prioridad_anterior?: number | null;
  prioridad_anterior?: string | null;
  id_prioridad_nuevo?: number | null;
  prioridad_nuevo?: string | null;
  cantidad_equipos_afectados?: number | null;
}

export interface TicketResumenTecnico {
  id: number;
  folio: string;
  estado: EstadoTicket;
  catalogo_incidencia: string;
  departamento_solicitante: string;
  fecha_inicio_atencion: string | null;
}

export interface TecnicoCargaActiva {
  asignados: number;
  en_progreso: number;
  en_espera: number;
  reabiertos: number;
  apoyos_activos: number;
  total: number;
  ticket_actual: TicketResumenTecnico | null;
  ticket_apoyo_actual: TicketResumenTecnico | null;
}

export interface TecnicoDisponible {
  id: number;
  nombre_completo: string;
  nick: string;
  id_departamento: number;
  departamento: string;
  carga_activa?: TecnicoCargaActiva;
}

export interface TicketFiltrosQuery {
  folio?: string;
  estado?: EstadoTicket;
  // 🛡️ [FASE 4.2 - ESCALABILIDAD] Filtros y paginación real server-side
  estados?: EstadoTicket[];
  prioridad?: string;
  id_tecnico?: number;
  sin_asignar?: boolean;
  id_departamento_ti?: number;
  id_departamento_solicitante?: number;
  id_usuario_solicitante?: number;
  fecha_desde?: string;
  fecha_hasta?: string;
  // 🛡️ [FASE 4.1 - ESCALABILIDAD] Excluye estados terminales en PostgreSQL
  solo_activos?: boolean;
  motivo_pausa?: string;
  sla_estado?: 'vencidos' | 'en_tiempo';
  participacion?: 'propios' | 'apoyo' | 'todos';
  orden?: 'sla_asignacion';
  q?: string;
  page?: number;
  limit?: number;
}

// 🛡️ [FASE 2.4 - TICKETS] Contratos de Comentarios (chat) y Adjuntos

export interface TicketComentarioItem {
  id: number;
  id_ticket: number;
  id_usuario_autor: number;
  usuario_autor: string;
  codigo_rol_autor: string;
  rol_autor: string;
  mensaje: string;
  es_interno: boolean;
  // 🛡️ [FASE 3.0 - COMENTARIOS] Trazabilidad de sistema y anulación lógica auditada
  is_sistema: boolean;
  is_anulado: boolean;
  id_usuario_anula: number | null;
  usuario_anula: string | null;
  fecha_anulacion: string | null;
  fecha_creacion: string;
}

export interface CreateTicketComentarioPayload {
  mensaje: string;
  es_interno?: boolean;
}

export interface TicketAdjuntoItem {
  id: number;
  id_ticket: number;
  id_usuario_sube: number;
  usuario_sube: string;
  nombre_archivo: string;
  peso_kb: number | null;
  fecha_subida: string;
}

// 🛡️ [FASE 3.5 - METRICAS Y BASE SOLUCIONES] Contratos espejo de GET /tickets/metricas y /tickets/base-soluciones

export interface MetricasFiltrosQuery {
  id_departamento_ti?: number;
  id_tecnico?: number;
  fecha_desde?: string;
  fecha_hasta?: string;
  // 🛡️ [FASE 4.3 - ESCALABILIDAD] Omite `tickets[]` cuando solo se muestran agregados
  incluir_detalle?: boolean;
}

export interface MetricaTicketReal {
  id: number;
  folio: string;
  estado: EstadoTicket;
  tipo_cierre: TipoCierre | null;
  conformidad_usuario: boolean | null;
  id_departamento: number;
  codigo_departamento: string;
  departamento: string;
  id_departamento_solicitante: number;
  departamento_solicitante: string;
  solicitante: string;
  id_catalogo: number;
  catalogo_incidencia: string;
  id_prioridad: number;
  prioridad: string;
  tiempo_max_asignacion_minutos: number;
  tiempo_meta_resolucion_horas: number;
  id_tecnico: number | null;
  tecnico: string | null;
  fecha_creacion: string;
  fecha_asignacion: string | null;
  fecha_resolucion: string | null;
  fecha_cierre: string | null;
  causa_raiz: string | null;
  solucion_aplicada: string | null;
  tiempo_asignacion_minutos: number;
  tiempo_efectivo_minutos: number;
  tiempo_pausa_minutos: number;
  pausa_repuesto_minutos: number;
  pausa_proveedor_minutos: number;
  pausa_usuario_minutos: number;
  pausa_autorizacion_minutos: number;
  ultimo_motivo_pausa: MotivoPausa | null;
  fecha_inicio_pausa_actual: string | null;
  tuvo_suplencia: boolean;
  cantidad_reaperturas: number;
  cantidad_transferencias: number;
  cumple_sla_asignacion: boolean | null;
  cumple_sla_resolucion: boolean | null;
}

export interface MetricasDepartamentoResumen {
  id_departamento: number;
  codigo_departamento: string;
  departamento: string;
  total: number;
  evaluables: number;
  resueltos_cerrados: number;
  cancelados: number;
  suplencias: number;
  reaperturas: number;
  transferencias: number;
  pct_sla_asignacion: number;
  pct_sla_resolucion: number;
  promedio_asignacion_minutos: number;
  promedio_efectivo_minutos: number;
  total_pausa_minutos: number;
}

export interface MetricasTecnicoResumen {
  id_tecnico: number;
  tecnico: string;
  id_departamento: number;
  departamento: string;
  total: number;
  resueltos_cerrados: number;
  reabiertos: number;
  pct_sla_resolucion: number;
  pct_reapertura: number;
  promedio_efectivo_minutos: number;
  total_pausa_minutos: number;
  participaciones_apoyo?: number;
  apoyos_activos?: number;
  minutos_efectivos_principal?: number;
  minutos_efectivos_apoyo?: number;
  minutos_efectivos_totales?: number;
  minutos_pausa_apoyo?: number;
}

export interface MetricasTopCatalogo {
  id_catalogo: number;
  catalogo_incidencia: string;
  departamento: string;
  cantidad: number;
  promedio_efectivo_minutos: number;
}

export interface MetricasSerieDiariaItem {
  fecha: string;
  evaluables: number;
  pct_sla_asignacion: number | null;
  pct_sla_resolucion: number | null;
  promedio_pausa_minutos: number | null;
  peso_pausa_pct: number | null;
  pct_conformidad_usuario: number | null;
  tasa_reapertura_pct: number | null;
  suplencias: number;
}

export interface MetricasResumenOperativo {
  total_tickets: number;
  total_evaluables: number;
  total_cancelados: number;
  total_resueltos_cerrados: number;
  pct_sla_asignacion: number;
  pct_sla_resolucion: number;
  promedio_asignacion_minutos: number;
  promedio_efectivo_minutos: number;
  promedio_pausa_minutos: number;
  pausas_por_motivo: {
    repuesto_compra_minutos: number;
    proveedor_externo_minutos: number;
    usuario_no_disponible_minutos: number;
    esperando_autorizacion_minutos: number;
  };
  gobernanza: {
    total_suplencias: number;
    total_reaperturas: number;
    total_transferencias: number;
    tasa_reapertura_pct: number;
    cierres_confirmados: number;
    cierres_administrativos: number;
    pct_conformidad_usuario: number;
  };
  por_departamento: MetricasDepartamentoResumen[];
  por_tecnico: MetricasTecnicoResumen[];
  top_catalogo: MetricasTopCatalogo[];
  serie_diaria?: MetricasSerieDiariaItem[];
}

export interface MetricasTicketsResponse {
  resumen: MetricasResumenOperativo;
  tickets: MetricaTicketReal[];
  detalle_truncado?: boolean;
  detalle_limite?: number;
}

// 🛡️ [C2 - ESCALABILIDAD] Contratos espejo de GET /tickets/dashboard-resumen
export interface DashboardResumenFiltrosQuery {
  fecha_desde?: string;
  fecha_hasta?: string;
  incluir_pares?: boolean;
}

export interface DashboardConteoEstados {
  total: number;
  abierto: number;
  asignado: number;
  en_progreso: number;
  en_espera: number;
  por_verificar: number;
  reabierto: number;
  cerrado: number;
  no_resuelto: number;
  cancelado: number;
}

export interface DashboardMatrizDepartamento {
  id_departamento: number;
  nombre: string;
  abiertos: number;
  asignados: number;
  en_progreso: number;
  en_espera: number;
  por_verificar: number;
  reabiertos: number;
  cerrados: number;
  no_resueltos: number;
  cancelados: number;
  total: number;
}

export interface DashboardMatrizPrioridad {
  prioridad: string;
  asignados: number;
  en_progreso: number;
  en_espera: number;
  por_verificar: number;
  reabiertos: number;
  cerrados: number;
  no_resueltos: number;
  total: number;
  total_titular?: number;
  apoyos?: number;
}

export interface DashboardTopSolicitante {
  nombre: string;
  cantidad: number;
  porcentaje: number;
}

export interface DashboardEstadoTecnico {
  id_tecnico: number;
  nombre_completo: string;
  departamento: string;
  asignados: number;
  en_progreso: number;
  en_espera: number;
  por_verificar: number;
  reabiertos: number;
  cerrados: number;
}

export interface DashboardPausaActiva {
  id_ticket: number;
  ultimo_motivo_pausa: MotivoPausa | null;
  tiempo_pausa_minutos: number;
  fecha_inicio_pausa_actual: string | null;
}

export interface DashboardComparativaParTecnico {
  id_tecnico: number;
  tecnico: string;
  casos: number;
  promedio_efectivo_minutos: number;
  suma_efectivo_minutos: number;
}

export interface DashboardComparativaParGrupo {
  id_departamento: number;
  departamento: string;
  id_catalogo: number;
  catalogo_incidencia: string;
  tecnicos: DashboardComparativaParTecnico[];
}

export interface DashboardApoyosTecnico {
  total: number;
  activos: number;
  terminales: number;
  minutos_totales: number;
}

export interface DashboardCalidadTecnico {
  reaperturas_historicas: number;
  tasa_reapertura: number;
}

export interface DashboardSerieValorItem {
  fecha: string;
  valor: number | null;
}

export interface DashboardSerieVolumenAreaItem {
  fecha: string;
  total: number;
  evaluables: number;
}

export interface DashboardCalidadArea {
  reaperturas_historicas: number;
  tasa_reapertura: number;
  meta_porcentaje: number;
}

export interface DashboardSlaArea {
  porcentaje: number | null;
  promedio_minutos: number | null;
  evaluables: number;
  base_evaluables?: number;
  serie_diaria: DashboardSerieValorItem[];
}

export interface DashboardPausaJustificadaTecnico {
  promedio_minutos: number;
  total_minutos_descontados: number;
  tickets_con_pausa: number;
  en_espera: number;
  base_evaluables?: number;
  serie_diaria?: DashboardSerieValorItem[];
}

export interface DashboardResueltosApoyoTecnico {
  resueltos_propios: number;
  evaluables_propios: number;
  apoyos_total: number;
  apoyos_activos: number;
  apoyos_terminales: number;
  apoyos_minutos_totales: number;
}

export interface DashboardResueltosCoberturaArea {
  resueltos: number;
  evaluables: number;
  suplencias_n1: number;
  apoyos_total: number;
  apoyos_minutos_totales: number;
  serie_diaria: DashboardSerieValorItem[];
}

export interface DashboardApoyosPorEstado {
  en_progreso: number;
  por_verificar: number;
  cerrados: number;
  no_resueltos: number;
  otros: number;
}

export type EstadoVivoTecnicoCorte =
  | 'atendiendo'
  | 'apoyando'
  | 'disponible'
  | 'sin_movimiento';

export interface DashboardDistribucionTecnico {
  id_tecnico: number;
  nombre_completo: string;
  departamento: string;
  asignados: number;
  en_progreso: number;
  en_espera: number;
  por_verificar: number;
  reabiertos: number;
  cerrados: number;
  no_resueltos: number;
  total_titular: number;
  apoyos_cantidad: number;
  apoyos_por_estado?: DashboardApoyosPorEstado;
  minutos_efectivos_principal: number;
  minutos_efectivos_apoyo: number;
  minutos_efectivos_totales: number;
  estado?: EstadoVivoTecnicoCorte;
  ticket_actual?: TicketResumenTecnico | null;
}

export interface DashboardTiempoTomaSerieItem {
  fecha: string;
  evaluados: number;
  promedio_minutos: number | null;
}

export interface DashboardSerieOperativaItem {
  fecha: string;
  total: number;
  resueltos: number;
}

export interface DashboardTiempoTomaTecnico {
  promedio_minutos: number | null;
  en_meta_porcentaje: number | null;
  evaluados: number;
  base_evaluables?: number;
  meta_minutos: number;
  serie_diaria?: DashboardTiempoTomaSerieItem[];
}

export interface DashboardResumenResponse {
  conteo_estados: DashboardConteoEstados;
  matriz_departamentos: DashboardMatrizDepartamento[];
  matriz_prioridad: DashboardMatrizPrioridad[];
  top_departamentos_solicitantes: DashboardTopSolicitante[];
  estados_por_tecnico: DashboardEstadoTecnico[];
  pausas_activas: DashboardPausaActiva[];
  comparativa_pares?: DashboardComparativaParGrupo[];
  conteo_propios?: DashboardConteoEstados;
  evaluables?: number;
  apoyos?: DashboardApoyosTecnico;
  participacion_total?: number;
  resueltos_operativos?: number;
  resueltos_apoyo?: DashboardResueltosApoyoTecnico;
  cola_activa_propios?: number;
  cola_activa_apoyos?: number;
  serie_operativa_diaria?: DashboardSerieOperativaItem[];
  calidad?: DashboardCalidadTecnico;
  pausa_justificada?: DashboardPausaJustificadaTecnico;
  tiempo_toma?: DashboardTiempoTomaTecnico;
  calidad_area?: DashboardCalidadArea;
  sla_asignacion?: DashboardSlaArea;
  sla_resolucion?: DashboardSlaArea;
  resueltos_cobertura?: DashboardResueltosCoberturaArea;
  serie_volumen_diaria?: DashboardSerieVolumenAreaItem[];
  distribucion_tecnicos?: DashboardDistribucionTecnico[];
  motivos_pausa_disponibles?: string[];
}

export interface BaseSolucionesFiltrosQuery {
  q?: string;
  id_catalogo?: number;
  id_departamento_ti?: number;
  limite?: number;
  // 🛡️ [FASE 4.3 - ESCALABILIDAD] Paginación real server-side
  page?: number;
  limit?: number;
}

export interface BaseSolucionItem {
  id: number;
  folio: string;
  estado: EstadoTicket;
  id_catalogo: number;
  catalogo_incidencia: string;
  id_departamento: number;
  codigo_departamento: string;
  departamento: string;
  prioridad: string;
  descripcion_incidencia: string;
  causa_raiz: string;
  solucion_aplicada: string;
  tecnico: string | null;
  fecha_resolucion: string | null;
  fecha_cierre: string | null;
}

// ============================================================================
// 🛡️ [INFORMES DE GESTIÓN POR ROL] Contratos de GET /api/tickets/informes-gestion
// ============================================================================

export type VistaInformeGestion = 'TECNICO' | 'MESA_TECNICA' | 'GERENTE_AREA' | 'GLOBAL';

export interface InformesGestionFiltrosQuery {
  fecha_desde?: string;
  fecha_hasta?: string;
  sub_gerencia_id?: number;
  tecnico_id?: number;
  oficina_id?: number;
  estado?: EstadoTicket;
  prioridad?: string;
}

export interface InformesGestionMeta {
  rol_sesion: string;
  vista: VistaInformeGestion;
  zona_horaria: 'America/Caracas';
  generado_en: string;
  filtros_aplicados: {
    fecha_desde: string;
    fecha_hasta: string;
    sub_gerencia_id: number | null;
    codigo_sub_gerencia: string | null;
    tecnico_id: number | null;
    oficina_id: number | null;
    estado: EstadoTicket | null;
    prioridad: string | null;
  };
}

export interface InformeGestionTecnicoPayload {
  kpis: {
    total_asignados: number;
    resueltos_cerrados: number;
    en_atencion_activos: number;
    en_espera: number;
    no_resueltos: number;
    reaperturas: number;
    pct_sla_resolucion: number;
    promedio_efectivo_minutos: number;
    total_efectivo_minutos: number;
    total_pausa_minutos: number;
    participaciones_apoyo: number;
    minutos_efectivos_apoyo: number;
  };
  desglose_sla: {
    en_meta: number;
    fuera_de_meta: number;
    pausados_descontados: {
      tickets_con_pausa: number;
      total_minutos_descontados: number;
      por_motivo: Array<{
        motivo: string;
        tickets: number;
        minutos: number;
      }>;
    };
  };
  graficos: {
    por_estado: Array<{
      estado: string;
      cantidad: number;
      pct: number;
    }>;
    top_departamentos: Array<{
      id_departamento: number;
      departamento: string;
      oficina: string;
      cantidad: number;
    }>;
  };
  bitacora_tickets: Array<{
    id: number;
    folio: string;
    rol_participacion: 'PRINCIPAL' | 'APOYO';
    estado: EstadoTicket;
    prioridad: string;
    catalogo_incidencia: string;
    departamento_solicitante: string;
    oficina_solicitante: string;
    fecha_creacion: string;
    fecha_resolucion: string | null;
    tiempo_efectivo_minutos: number;
    tiempo_pausa_minutos: number;
    meta_resolucion_minutos: number;
    cumple_sla_resolucion: boolean | null;
    ultimo_motivo_pausa: string | null;
  }>;
  hallazgos_repuestos: Array<{
    id: number;
    folio: string;
    tipo_hallazgo: 'PAUSA_REPUESTO_PROVEEDOR' | 'NO_RESUELTO';
    estado: EstadoTicket;
    prioridad: string;
    catalogo_incidencia: string;
    departamento_solicitante: string;
    motivo_pausa: string | null;
    causa_raiz: string | null;
    observacion: string | null;
    tiempo_pausa_minutos: number;
    fecha_referencia: string;
  }>;
}

export interface InformeGestionMesaTecnicaPayload {
  kpis: {
    total_ingresados_periodo: number;
    alcance_n1_ti_mt: number;
    resueltos_fcr_n1: number;
    pct_fcr_sobre_n1: number;
    pct_fcr_global: number;
    promedio_triaje_asignacion_minutos: number;
    pct_sla_asignacion_n1: number;
    suplencias_ejecutadas: number;
    reaperturas: number;
    tasa_reapertura_pct: number;
    cierres_confirmados: number;
    cierres_administrativos: number;
    pct_conformidad_usuario: number;
  };
  embudo_derivacion: {
    ingresados_totales: number;
    resueltos_directo_n1: number;
    en_cola_n1: number;
    derivados_por_sub_gerencia: Array<{
      id_departamento: number;
      codigo: string;
      sub_gerencia: string;
      directos_catalogo: number;
      transferidos_desde_n1: number;
      total: number;
    }>;
    cancelados: number;
  };
  curva_diaria: Array<{
    fecha: string;
    ingresados: number;
    fcr_n1: number;
    derivados: number;
    cierres_confirmados: number;
    cierres_administrativos: number;
    suplencias: number;
    reaperturas: number;
  }>;
  bandeja_control: Array<{
    id: number;
    folio: string;
    categoria_control:
      | 'POR_VERIFICAR'
      | 'ABIERTO_N1'
      | 'REABIERTO'
      | 'SUPLENCIA'
      | 'CIERRE_ADMINISTRATIVO';
    estado: EstadoTicket;
    codigo_sub_gerencia: string;
    sub_gerencia: string;
    prioridad: string;
    solicitante: string;
    departamento_solicitante: string;
    tecnico: string | null;
    tipo_cierre: TipoCierre | null;
    tuvo_suplencia: boolean;
    cantidad_reaperturas: number;
    minutos_en_estado_actual: number;
    fecha_creacion: string;
  }>;
}

export interface InformeGestionGerenteAreaPayload {
  kpis: {
    sub_gerencia_id: number;
    codigo_sub_gerencia: string;
    sub_gerencia: string;
    total_tickets: number;
    evaluables: number;
    resueltos_cerrados: number;
    activos: number;
    en_espera: number;
    no_resueltos: number;
    pct_sla_asignacion: number;
    pct_sla_resolucion: number;
    promedio_asignacion_minutos: number;
    promedio_efectivo_minutos: number;
    total_pausa_minutos: number;
    suplencias_recibidas: number;
    reaperturas: number;
  };
  comparativa_tecnicos: Array<{
    tecnico_id: number;
    tecnico: string;
    asignados_principal: number;
    resueltos_cerrados: number;
    activos: number;
    en_espera: number;
    reabiertos: number;
    pct_sla_resolucion: number;
    promedio_efectivo_minutos: number;
    minutos_efectivos_principal: number;
    participaciones_apoyo: number;
    minutos_efectivos_apoyo: number;
    minutos_efectivos_totales: number;
    total_pausa_minutos: number;
  }>;
  motivos_pausa: Array<{
    motivo: string;
    tickets_afectados: number;
    minutos_totales: number;
    pct_minutos: number;
  }>;
  detalle_equipo: Array<{
    id: number;
    folio: string;
    estado: EstadoTicket;
    prioridad: string;
    catalogo_incidencia: string;
    departamento_solicitante: string;
    tecnico_id: number | null;
    tecnico: string | null;
    cantidad_apoyos: number;
    tiempo_asignacion_minutos: number;
    tiempo_efectivo_minutos: number;
    tiempo_pausa_minutos: number;
    cumple_sla_asignacion: boolean | null;
    cumple_sla_resolucion: boolean | null;
    tuvo_suplencia: boolean;
    ultimo_motivo_pausa: string | null;
    fecha_creacion: string;
  }>;
}

export interface InformeGestionGlobalPayload {
  kpis: {
    total_tickets: number;
    evaluables: number;
    resueltos_cerrados: number;
    activos: number;
    en_espera: number;
    no_resueltos: number;
    cancelados: number;
    pct_sla_asignacion: number;
    pct_sla_resolucion: number;
    pct_fcr_n1: number;
    promedio_asignacion_minutos: number;
    promedio_efectivo_minutos: number;
    total_pausa_minutos: number;
    pct_conformidad_usuario: number;
    tasa_reapertura_pct: number;
    total_suplencias: number;
  };
  evolucion_mensual: Array<{
    periodo: string;
    total: number;
    evaluables: number;
    resueltos_cerrados: number;
    pct_sla_asignacion: number;
    pct_sla_resolucion: number;
    promedio_efectivo_minutos: number;
    total_pausa_minutos: number;
  }>;
  benchmarking_areas: Array<{
    sub_gerencia_id: number;
    codigo: string;
    sub_gerencia: string;
    total: number;
    evaluables: number;
    resueltos_cerrados: number;
    pct_sla_asignacion: number;
    pct_sla_resolucion: number;
    promedio_asignacion_minutos: number;
    promedio_efectivo_minutos: number;
    total_pausa_minutos: number;
    suplencias: number;
    reaperturas: number;
    transferencias_salientes: number;
  }>;
  top_oficinas_departamentos: {
    top_oficinas: Array<{
      oficina_id: number;
      codigo_oficina: string;
      oficina: string;
      total: number;
      resueltos_cerrados: number;
      pct_sla_resolucion: number;
    }>;
    top_departamentos: Array<{
      departamento_id: number;
      departamento: string;
      oficina: string;
      total: number;
      resueltos_cerrados: number;
      promedio_efectivo_minutos: number;
    }>;
  };
  resumen_sub_gerencias: Array<{
    sub_gerencia_id: number;
    codigo: string;
    sub_gerencia: string;
    tecnicos_activos: number;
    carga_activa: number;
    en_espera: number;
    resueltos_cerrados: number;
    no_resueltos: number;
    cierres_administrativos: number;
    pct_sla_asignacion: number;
    pct_sla_resolucion: number;
    pct_conformidad_usuario: number;
  }>;
}

export type InformeGestionPayload =
  | InformeGestionTecnicoPayload
  | InformeGestionMesaTecnicaPayload
  | InformeGestionGerenteAreaPayload
  | InformeGestionGlobalPayload;

export interface InformesGestionResponse {
  meta: InformesGestionMeta;
  payload: InformeGestionPayload;
}
